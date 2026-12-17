import 'dart:async';

import 'package:ecommerce/core/cache/disk_cache.dart';
import 'package:ecommerce/core/cache/memory_cache.dart';
import 'package:ecommerce/core/network/paged.dart';
import 'package:ecommerce/features/products/data/models/product.dart';
import 'package:ecommerce/features/products/data/models/review.dart';
import 'package:ecommerce/features/products/data/services/product_service.dart';
import 'package:ecommerce/features/products/domain/repositories/product_repository.dart';

class ProductRepositoryImpl implements ProductRepository {
  ProductRepositoryImpl(this._cache, this._disk);

  final MemoryCache _cache;
  final DiskCache _disk;
  static const _ttl = Duration(minutes: 3);

  String _listKey({
    required int page,
    required int limit,
    String? search,
    int? categoryId,
    int? subcategoryId,
    bool? featured,
    bool? onSale,
    String? sort,
  }) =>
      'products:$page:$limit:${search ?? ''}:${categoryId ?? ''}:${subcategoryId ?? ''}:${featured ?? ''}:${onSale ?? ''}:${sort ?? ''}';

  @override
  Future<Paged<Product>> list({
    int page = 1,
    int limit = 10,
    String? search,
    int? categoryId,
    int? subcategoryId,
    bool? featured,
    bool? onSale,
    String? sort,
    bool force = false,
  }) async {
    final key = _listKey(
      page: page,
      limit: limit,
      search: search,
      categoryId: categoryId,
      subcategoryId: subcategoryId,
      featured: featured,
      onSale: onSale,
      sort: sort,
    );
    if (!force) {
      final hit = _cache.fresh<Paged<Product>>(key);
      if (hit != null) return hit;
    }
    final result = await ProductService.list(
      page: page,
      limit: limit,
      search: search,
      categoryId: categoryId,
      subcategoryId: subcategoryId,
      featured: featured,
      onSale: onSale,
      sort: sort,
    );
    _cache.put(key, result, _ttl);
    if (page == 1) {
      unawaited(_disk.saveMaps(key, [for (final item in result.items) item.toJson()]));
    }
    return result;
  }

  @override
  List<Product>? peekList({
    int page = 1,
    int limit = 10,
    String? search,
    int? categoryId,
    int? subcategoryId,
    bool? featured,
    bool? onSale,
    String? sort,
  }) {
    final key = _listKey(
      page: page,
      limit: limit,
      search: search,
      categoryId: categoryId,
      subcategoryId: subcategoryId,
      featured: featured,
      onSale: onSale,
      sort: sort,
    );
    final cached = _cache.peek<Paged<Product>>(key);
    if (cached != null) return cached.items;
    final saved = _disk.maps(key);
    if (saved == null) return null;
    final items = saved.map(Product.fromJson).toList();
    _cache.put(key, Paged(items, PageMeta(page: page, limit: limit, total: items.length)), _ttl);
    return items;
  }

  @override
  Product? peek(int id) {
    final key = 'product:$id';
    final cached = _cache.peek<Product>(key);
    if (cached != null) return cached;
    final saved = _disk.map(key);
    if (saved == null) return null;
    final product = Product.fromJson(saved);
    _cache.put(key, product, _ttl);
    return product;
  }

  @override
  Future<Product> get(int id, {bool force = false}) async {
    final key = 'product:$id';
    if (!force) {
      final hit = _cache.fresh<Product>(key);
      if (hit != null) return hit;
    }
    final product = await ProductService.get(id);
    _cache.put(key, product, _ttl);
    await _disk.saveMap(key, product.toJson());
    return product;
  }

  @override
  Future<Paged<Review>> reviews(int productId, {int page = 1, int limit = 10}) {
    final key = 'reviews:$productId:$page';
    final hit = page == 1 ? _cache.fresh<Paged<Review>>(key) : null;
    if (hit != null) return Future.value(hit);
    return ProductService.reviews(productId, page: page, limit: limit).then((pageResult) {
      if (page == 1) _cache.put(key, pageResult, _ttl);
      return pageResult;
    });
  }

  @override
  void invalidate() {
    _cache.dropPrefix('product');
    _cache.dropPrefix('reviews');
  }
}
