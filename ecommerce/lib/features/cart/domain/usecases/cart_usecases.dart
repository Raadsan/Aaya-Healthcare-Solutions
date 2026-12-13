import 'package:ecommerce/features/cart/data/models/cart.dart';
import 'package:ecommerce/features/cart/data/services/cart_service.dart';

class CartUseCases {
  Future<Cart> get() => CartService.get();
  Future<Cart> add(int productId, {int? variantId, int quantity = 1}) =>
      CartService.add(productId, variantId: variantId, quantity: quantity);
  Future<Cart> update(int itemId, int quantity) => CartService.update(itemId, quantity);
  Future<Cart> remove(int itemId) => CartService.remove(itemId);
  Future<Cart> clear() => CartService.clear();
}
