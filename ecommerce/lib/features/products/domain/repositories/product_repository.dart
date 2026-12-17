import 'package:ecommerce/core/network/paged.dart';
import 'package:ecommerce/features/products/data/models/product.dart';
import 'package:ecommerce/features/products/data/models/review.dart';

abstract class ProductRepository {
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
  });

  Future<Product> get(int id, {bool force = false});
  Product? peek(int id);
  List<Product>? peekList({
    int page = 1,
    int limit = 10,
    String? search,
    int? categoryId,
    int? subcategoryId,
    bool? featured,
    bool? onSale,
    String? sort,
  });
  Future<Paged<Review>> reviews(int productId, {int page = 1, int limit = 10});
  void invalidate();
}

class ProductUseCases {
  ProductUseCases(this._repo);
  final ProductRepository _repo;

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
  }) =>
      _repo.list(
        page: page,
        limit: limit,
        search: search,
        categoryId: categoryId,
        subcategoryId: subcategoryId,
        featured: featured,
        onSale: onSale,
        sort: sort,
        force: force,
      );

  Future<Product> get(int id, {bool force = false}) => _repo.get(id, force: force);
  Product? peek(int id) => _repo.peek(id);
  List<Product>? peekList({
    int page = 1,
    int limit = 10,
    String? search,
    int? categoryId,
    int? subcategoryId,
    bool? featured,
    bool? onSale,
    String? sort,
  }) =>
      _repo.peekList(
        page: page,
        limit: limit,
        search: search,
        categoryId: categoryId,
        subcategoryId: subcategoryId,
        featured: featured,
        onSale: onSale,
        sort: sort,
      );
  Future<Paged<Review>> reviews(int productId, {int page = 1, int limit = 10}) =>
      _repo.reviews(productId, page: page, limit: limit);
}
