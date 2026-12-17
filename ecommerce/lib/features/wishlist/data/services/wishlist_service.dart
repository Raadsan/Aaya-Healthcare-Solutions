import 'package:ecommerce/core/utils/json_utils.dart';
import 'package:ecommerce/features/products/data/models/product.dart';

import 'package:ecommerce/core/network/api_client.dart';

ApiClient get _api => ApiClient.instance;

class WishlistService {
  /// Returns wishlist entries; each carries the product summary.
  static Future<List<Product>> list() async {
    final res = await _api.get('/wishlist');
    return [
      for (final item in res.list.whereType<Map>())
        Product.fromJson(
          asMap(item['product']).isNotEmpty ? asMap(item['product']) : Map<String, dynamic>.from(item),
        ),
    ];
  }

  static Future<void> add(int productId) => _api.post('/wishlist', body: {'productId': productId});
  static Future<void> remove(int productId) => _api.delete('/wishlist/$productId');
}
