import 'package:ecommerce/features/cart/data/models/cart.dart';

import 'package:ecommerce/core/network/api_client.dart';

ApiClient get _api => ApiClient.instance;

class CartService {
  static Future<Cart> get() async => Cart.fromJson((await _api.get('/cart')).map);

  static Future<Cart> add(int productId, {int? variantId, int quantity = 1}) async =>
      Cart.fromJson((await _api.post('/cart/items', body: {
        'productId': productId,
        'variantId': ?variantId,
        'quantity': quantity,
      }))
          .map);

  static Future<Cart> update(int itemId, int quantity) async =>
      Cart.fromJson((await _api.put('/cart/items/$itemId', body: {'quantity': quantity})).map);

  static Future<Cart> remove(int itemId) async => Cart.fromJson((await _api.delete('/cart/items/$itemId')).map);

  static Future<Cart> clear() async => Cart.fromJson((await _api.delete('/cart')).map);
}
