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
  HomeViewModel({required this.bannersRepo, required this.categoriesRepo, required this.products});

  final AdvertisementRepository bannersRepo;
  final CategoryRepository categoriesRepo;
  final ProductUseCases products;

  final banners = HomeSection<Advertisement>();
  final categories = HomeSection<Category>();
  final featured = HomeSection<Product>();
  final discounted = HomeSection<Product>();
  final top = HomeSection<Product>();

  Future<void> load({bool force = false}) async {
    await Future.wait([
      _fill<Advertisement>(banners, bannersRepo.peek(), () => bannersRepo.list(force: force), force: force),
      _fill<Category>(categories, categoriesRepo.peek(), () => categoriesRepo.list(force: force), force: force),
      _fill<Product>(featured, null, () async => (await products.list(featured: true, limit: 10, force: force)).items, force: force),
      _fill<Product>(discounted, null, () async => (await products.list(onSale: true, limit: 10, force: force)).items, force: force),
      _fill<Product>(
        top,
        null,
        () async {
          final page = await products.list(sort: 'top', featured: false, onSale: false, limit: 20, force: force);
          return [
            for (final item in page.items)
              if (!item.isFeatured && !item.hasDiscount) item,
          ].take(10).toList();
        },
        force: force,
      ),
    ]);
  }

  Future<void> _fill<T>(HomeSection<T> section, List<T>? cached, Future<List<T>> Function() fetch, {bool force = false}) async {
    if (force) {
      section.loading = true;
      section.error = null;
      notifyListeners();
    } else if (cached != null && cached.isNotEmpty) {
      section.items = cached;
      section.loading = false;
      notifyListeners();
    } else if (section.items.isEmpty) {
      section.loading = true;
      section.error = null;
      notifyListeners();
    }
    try {
      section.items = await fetch();
      section.error = null;
    } catch (e) {
      if (section.items.isEmpty) section.error = e.toString();
    }
    section.loading = false;
    notifyListeners();
  }
}
