import 'package:flutter/foundation.dart' hide Category;

import 'package:ecommerce/features/categories/data/models/category.dart';
import 'package:ecommerce/features/categories/data/repositories/category_repository.dart';
import 'package:ecommerce/features/home/data/models/advertisement.dart';
import 'package:ecommerce/features/home/data/repositories/advertisement_repository.dart';
import 'package:ecommerce/features/products/data/models/product.dart';
import 'package:ecommerce/features/products/domain/repositories/product_repository.dart';

/// One home block with its own loading flag, so each section can shimmer on its own.
class HomeSection<T> {
  List<T> items = [];
  bool loading = true;
  String? error;
}

/// Loads home data. Cached rows show immediately; a newer copy arrives behind them.
class HomeViewModel extends ChangeNotifier {
  HomeViewModel({required this.bannersRepo, required this.categoriesRepo, required this.products}) {
    _seed(banners, bannersRepo.peek());
    _seed(categories, categoriesRepo.peek());
    _seed(featured, products.peekList(featured: true, limit: 10));
    _seed(discounted, products.peekList(onSale: true, limit: 10));
    _seed(top, _topFrom(products.peekList(sort: 'top', featured: false, onSale: false, limit: 20)));
  }

  final AdvertisementRepository bannersRepo;
  final CategoryRepository categoriesRepo;
  final ProductUseCases products;

  final banners = HomeSection<Advertisement>();
  final categories = HomeSection<Category>();
  final featured = HomeSection<Product>();
  final discounted = HomeSection<Product>();
  final top = HomeSection<Product>();
  bool _alive = true;

  void _tick() {
    if (_alive) notifyListeners();
  }

  void _seed<T>(HomeSection<T> section, List<T>? cached) {
    if (cached == null || cached.isEmpty) return;
    section.items = cached;
    section.loading = false;
  }

  List<Product>? _topFrom(List<Product>? items) {
    if (items == null) return null;
    return [
      for (final item in items)
        if (!item.isFeatured && !item.hasDiscount) item,
    ].take(10).toList();
  }

  @override
  void dispose() {
    _alive = false;
    super.dispose();
  }

  Future<void> load({bool force = false}) async {
    await Future.wait([
      _fill<Advertisement>(banners, bannersRepo.peek(), () => bannersRepo.list(force: force), force: force),
      _fill<Category>(categories, categoriesRepo.peek(), () => categoriesRepo.list(force: force), force: force),
      _fill<Product>(featured, products.peekList(featured: true, limit: 10), () async => (await products.list(featured: true, limit: 10, force: force)).items, force: force),
      _fill<Product>(discounted, products.peekList(onSale: true, limit: 10), () async => (await products.list(onSale: true, limit: 10, force: force)).items, force: force),
      _fill<Product>(
        top,
        _topFrom(products.peekList(sort: 'top', featured: false, onSale: false, limit: 20)),
        () async {
          final page = await products.list(sort: 'top', featured: false, onSale: false, limit: 20, force: force);
          return _topFrom(page.items) ?? [];
        },
        force: force,
      ),
    ]);
  }

  Future<void> _fill<T>(HomeSection<T> section, List<T>? cached, Future<List<T>> Function() fetch, {bool force = false}) async {
    if (!_alive) return;
    if (force) {
      section.loading = true;
      section.error = null;
      _tick();
    } else if (cached != null && cached.isNotEmpty) {
      section.items = cached;
      section.loading = false;
      _tick();
    } else if (section.items.isEmpty) {
      section.loading = true;
      section.error = null;
      _tick();
    }
    try {
      section.items = await fetch();
      section.error = null;
    } catch (e) {
      if (section.items.isEmpty) section.error = e.toString();
    }
    if (!_alive) return;
    section.loading = false;
    _tick();
  }
}
