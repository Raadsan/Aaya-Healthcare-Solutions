import 'package:ecommerce/core/network/paged.dart';
import 'package:ecommerce/core/utils/json_utils.dart';
import 'package:ecommerce/features/products/data/models/product.dart';
import 'package:ecommerce/features/products/data/models/review.dart';

import 'package:ecommerce/core/network/api_client.dart';

ApiClient get _api => ApiClient.instance;

class ProductService {
  /// [sort]: newest | top | price_asc | price_desc
  static Future<Paged<Product>> list({
    int page = 1,
    int limit = 10,
    String? search,
    int? categoryId,
    int? subcategoryId,
    bool? featured,
    bool? onSale,
    String? sort,
  }) async {
    final res = await _api.get('/products', query: {
      'page': page,
      'limit': limit,
      'isActive': 'true',
      'search': search,
      'categoryId': categoryId,
      'subcategoryId': subcategoryId,
      if (featured != null) 'isFeatured': featured ? 'true' : 'false',
      if (onSale != null) 'onSale': onSale ? 'true' : 'false',
      'sort': sort,
    });
    return Paged(asList(res.data, Product.fromJson), PageMeta.fromJson(res.meta));
  }

  static Future<Product> get(int id) async => Product.fromJson((await _api.get('/products/$id')).map);

  static Future<Paged<Review>> reviews(int productId, {int page = 1, int limit = 10}) async {
    final res = await _api.get('/products/$productId/reviews', query: {'page': page, 'limit': limit});
    return Paged(asList(res.data, Review.fromJson), PageMeta.fromJson(res.meta));
  }
}
