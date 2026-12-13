import 'package:flutter/foundation.dart';

import 'package:ecommerce/core/cache/memory_cache.dart';
import 'package:ecommerce/core/constants/so_messages.dart';
import 'package:ecommerce/core/network/paged.dart';

/// Loads a paged list: shows cached rows at once, then refreshes behind them.
/// [loadMore] lives here so screens only draw the rows.
class PagedResource<T> extends ChangeNotifier {
  PagedResource({
    required this.fetch,
    required this.cache,
    this.cacheKey,
    this.ttl = const Duration(seconds: 45),
    this.bus,
    this.watchPrefix,
    this.onPage,
  }) {
    _bus = bus;
    _bus?.addListener(_onBus);
    final cached = cacheKey == null ? null : cache.peek<Paged<T>>(cacheKey!);
    if (cached != null) {
      _apply(cached, silent: true);
      loading = false;
    }
  }

  final Future<Paged<T>> Function(int page) fetch;
  final MemoryCache cache;
  final String? cacheKey;
  final Duration ttl;
  final CacheBus? bus;
  final String? watchPrefix;
  final void Function(PageMeta meta)? onPage;

  CacheBus? _bus;
  final List<T> items = [];
  PageMeta? meta;
  bool loading = true;
  bool refreshing = false;
  bool loadingMore = false;
  String? error;
  int _token = 0;
  bool _disposed = false;

  bool get hasMore => meta?.hasMore ?? false;

  void _apply(Paged<T> page, {bool append = false, bool silent = false}) {
    if (!append) items.clear();
    items.addAll(page.items);
    meta = page.meta;
    error = null;
    if (!silent) onPage?.call(page.meta);
  }

  void _notify() {
    if (_disposed) return;
    notifyListeners();
  }

  void _onBus() {
    if (_disposed || watchPrefix == null) return;
    final prefix = _bus?.lastPrefix ?? '';
    if (prefix != watchPrefix && prefix != '*') return;
    load(force: true);
  }

  /// [force] skips a still-fresh cache. Existing rows stay on screen.
  Future<void> load({bool force = false}) async {
    final token = ++_token;
    if (!force && cacheKey != null) {
      final hit = cache.fresh<Paged<T>>(cacheKey!);
      if (hit != null) {
        _apply(hit);
        loading = false;
        refreshing = false;
        _notify();
        return;
      }
    }
    final stale = cacheKey == null ? null : cache.peek<Paged<T>>(cacheKey!);
    if (stale != null && items.isEmpty) _apply(stale, silent: true);
    if (items.isEmpty) {
      loading = true;
      error = null;
    } else {
      refreshing = true;
    }
    _notify();
    try {
      final page = await fetch(1);
      if (_disposed || token != _token) return;
      _apply(page);
      if (cacheKey != null) cache.put(cacheKey!, page, ttl);
    } catch (e) {
      if (_disposed || token != _token) return;
      if (items.isEmpty) error = So.of(e);
    }
    if (_disposed || token != _token) return;
    loading = false;
    refreshing = false;
    _notify();
  }

  Future<void> loadMore() async {
    if (loading || loadingMore || refreshing || !hasMore) return;
    final token = _token;
    loadingMore = true;
    _notify();
    try {
      final page = await fetch(meta!.page + 1);
      if (_disposed || token != _token) return;
      _apply(page, append: true, silent: true);
    } catch (_) {
      // The next scroll tries again.
    }
    if (_disposed || token != _token) return;
    loadingMore = false;
    _notify();
  }

  @override
  void dispose() {
    _disposed = true;
    _token++;
    _bus?.removeListener(_onBus);
    super.dispose();
  }
}
