import 'package:ecommerce/features/products/data/models/product.dart';
import 'package:ecommerce/features/wishlist/data/services/wishlist_service.dart';

class WishlistUseCases {
  Future<List<Product>> list({bool force = false}) => WishlistService.list();
  Future<void> add(int productId) => WishlistService.add(productId);
  Future<void> remove(int productId) => WishlistService.remove(productId);
}
