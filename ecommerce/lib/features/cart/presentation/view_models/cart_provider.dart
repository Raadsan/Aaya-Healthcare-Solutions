import 'dart:async';

import 'package:flutter/foundation.dart';

import 'package:ecommerce/core/constants/so_messages.dart';
import 'package:ecommerce/core/storage/local_storage.dart';
import 'package:ecommerce/features/cart/data/models/cart.dart';
import 'package:ecommerce/features/cart/domain/usecases/cart_usecases.dart';

/// Cart shown from local storage immediately. Quantity changes update the
/// screen first, then sync to the server in the background.
class CartProvider extends ChangeNotifier {
  CartProvider(this._cart) {
    final saved = LocalStorage.cart;
    if (saved != null) {
      cart = Cart.fromJson(saved);
      loaded = cart.items.isNotEmpty || saved.isNotEmpty;
    }
  }

  final CartUseCases _cart;
  Cart cart = Cart();
  Cart _remote = Cart();
  bool loading = false;
  bool loaded = false;
  String? error;

  int _rev = 0;
  int _sentRev = 0;
  bool _syncing = false;
  bool _remoteKnown = false;
  int _tempId = -1;
  final List<(int, Completer<void>)> _waiters = [];

  /// Number of products in the cart, not the sum of their quantities.
  int get count => cart.items.length;

  Future<void> load({bool force = false}) async {
    if (!loaded) {
      loading = true;
      error = null;
      notifyListeners();
    }
    try {
      final fresh = await _cart.get();
      _remote = fresh;
      _remoteKnown = true;
      if (_rev == _sentRev) {
        cart = fresh;
        await LocalStorage.setCart(fresh.toJson());
      } else {
        _adoptServerIds();
        _kick();
      }
      loaded = true;
      error = null;
    } catch (e) {
      if (!loaded) error = So.of(e);
      if (!_remoteKnown) _failWaiters(e);
    }
    loading = false;
    notifyListeners();
  }

  /// Updates the cart on screen at once, then syncs.
  Future<void> add({
    required int productId,
    int? variantId,
    int quantity = 1,
    required String name,
    String? image,
    String? variantName,
    required double unitPrice,
    required double discountPercent,
  }) {
    final items = [...cart.items];
    final index = items.indexWhere((item) => item.productId == productId && item.variantId == variantId);
    if (index >= 0) {
      items[index] = items[index].copy(quantity: items[index].quantity + quantity);
    } else {
      final line = unitPrice * (1 - discountPercent / 100) * quantity;
      items.insert(
        0,
        CartItem(
          id: _tempId--,
          productId: productId,
          variantId: variantId,
          quantity: quantity,
          productName: name,
          productImage: image,
          variantName: variantName,
          unitPrice: unitPrice,
          discountPercent: discountPercent,
          lineTotal: line,
        ),
      );
    }
    return _commit(Cart.fromItems(items));
  }

  Future<void> setQuantity(CartItem item, int quantity) {
    final items = [...cart.items];
    final index = items.indexWhere((e) => e.id == item.id);
    if (index < 0) return Future.value();
    if (quantity <= 0) {
      items.removeAt(index);
    } else {
      items[index] = items[index].copy(quantity: quantity);
    }
    return _commit(Cart.fromItems(items));
  }

  Future<void> remove(CartItem item) => setQuantity(item, 0);

  Future<void> clear() => _commit(Cart());

  /// Waits until the on-screen cart has been saved on the server.
  Future<void> ensureSynced() async {
    if (!_remoteKnown) await load();
    if (_rev == _sentRev && !_syncing) return;
    final done = Completer<void>();
    _waiters.add((_rev, done));
    _kick();
    return done.future;
  }

  /// After checkout the server empties the cart.
  void reset() {
    cart = Cart();
    _remote = Cart();
    _sentRev = ++_rev;
    loaded = true;
    LocalStorage.setCart(null);
    notifyListeners();
  }

  Future<void> _commit(Cart next) {
    cart = next;
    loaded = true;
    error = null;
    final rev = ++_rev;
    LocalStorage.setCart(next.toJson());
    notifyListeners();
    final done = Completer<void>();
    _waiters.add((rev, done));
    _kick();
    return done.future;
  }

  void _failWaiters(Object error) {
    for (final (_, waiter) in _waiters) {
      if (!waiter.isCompleted) waiter.completeError(error);
    }
    _waiters.clear();
  }

  void _kick() {
    if (_syncing || !_remoteKnown) return;
    _syncing = true;
    unawaited(_drain());
  }

  Future<void> _drain() async {
    Object? failure;
    try {
      while (_rev != _sentRev) {
        final target = _rev;
        final desired = cart;
        await _push(desired);
        if (_rev == target) {
          cart = _remote;
          _sentRev = target;
        } else {
          _adoptServerIds();
        }
        await LocalStorage.setCart(cart.toJson());
        notifyListeners();
      }
    } catch (e) {
      failure = e;
      cart = _remote;
      _sentRev = _rev;
      error = So.of(e);
      await LocalStorage.setCart(cart.toJson());
      notifyListeners();
    } finally {
      _syncing = false;
      if (failure != null) {
        for (final (_, waiter) in _waiters) {
          waiter.completeError(failure);
        }
        _waiters.clear();
      } else {
        _waiters.removeWhere((entry) {
          if (entry.$1 <= _sentRev) {
            entry.$2.complete();
            return true;
          }
          return false;
        });
        if (_rev != _sentRev) _kick();
      }
    }
  }

  Future<void> _push(Cart desired) async {
    if (desired.isEmpty) {
      if (_remote.items.isNotEmpty) _remote = await _cart.clear();
      return;
    }
    for (final remote in [..._remote.items]) {
      final kept = desired.items.any((item) => item.productId == remote.productId && item.variantId == remote.variantId);
      if (!kept) _remote = await _cart.remove(remote.id);
    }
    for (final item in desired.items) {
      final remote = _remote.items.where((r) => r.productId == item.productId && r.variantId == item.variantId).firstOrNull;
      if (remote == null) {
        _remote = await _cart.add(item.productId, variantId: item.variantId, quantity: item.quantity);
      } else if (remote.quantity != item.quantity) {
        _remote = await _cart.update(remote.id, item.quantity);
      }
    }
  }

  void _adoptServerIds() {
    final next = <CartItem>[];
    for (final item in cart.items) {
      final match = _remote.items.where((r) => r.productId == item.productId && r.variantId == item.variantId).firstOrNull;
      if (match == null) {
        next.add(item);
      } else if (match.quantity == item.quantity) {
        next.add(match);
      } else {
        next.add(CartItem(
          id: match.id,
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          productName: match.productName,
          productImage: match.productImage,
          variantName: match.variantName,
          unitPrice: match.unitPrice,
          discountPercent: match.discountPercent,
          lineTotal: match.unitPrice * (1 - match.discountPercent / 100) * item.quantity,
        ));
      }
    }
    cart = Cart.fromItems(next);
  }
}
