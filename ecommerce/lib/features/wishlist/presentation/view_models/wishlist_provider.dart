import 'package:flutter/foundation.dart';

import 'package:ecommerce/core/constants/so_messages.dart';
import 'package:ecommerce/core/storage/local_storage.dart';
import 'package:ecommerce/features/products/data/models/product.dart';
import 'package:ecommerce/features/wishlist/domain/usecases/wishlist_usecases.dart';

class WishlistProvider extends ChangeNotifier {
  WishlistProvider(this._wishlist) {
    final saved = LocalStorage.wishlist;
    if (saved != null) {
      items = saved.map(Product.fromJson).toList();
      _ids.addAll(items.map((p) => p.id));
      loaded = true;
    }
  }

  final WishlistUseCases _wishlist;
  List<Product> items = [];
  final Set<int> _ids = {};
  bool loading = false;
  bool loaded = false;
  String? error;

  bool contains(int productId) => _ids.contains(productId);

  Future<void> _persist() => LocalStorage.setWishlist([for (final item in items) item.toJson()]);

  Future<void> load({bool force = false}) async {
    if (!loaded) {
      loading = true;
      error = null;
      notifyListeners();
    }
    try {
      items = await _wishlist.list();
      _ids
        ..clear()
        ..addAll(items.map((p) => p.id));
      loaded = true;
      error = null;
      await _persist();
    } catch (e) {
      if (!loaded) error = So.of(e);
    }
    loading = false;
    notifyListeners();
  }

  /// Heart updates immediately. The server call happens afterwards.
  Future<bool> toggle(Product product) async {
    final adding = !_ids.contains(product.id);
    if (adding) {
      _ids.add(product.id);
      items.insert(0, product);
    } else {
      _ids.remove(product.id);
      items.removeWhere((p) => p.id == product.id);
    }
    loaded = true;
    notifyListeners();
    await _persist();
    try {
      if (adding) {
        await _wishlist.add(product.id);
      } else {
        await _wishlist.remove(product.id);
      }
      return adding;
    } catch (e) {
      if (adding) {
        _ids.remove(product.id);
        items.removeWhere((p) => p.id == product.id);
      } else {
        _ids.add(product.id);
        items.insert(0, product);
      }
      notifyListeners();
      await _persist();
      rethrow;
    }
  }

  void clear() {
    items = [];
    _ids.clear();
    loaded = false;
    LocalStorage.setWishlist(null);
    notifyListeners();
  }
}
