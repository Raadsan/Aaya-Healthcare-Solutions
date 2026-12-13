import 'package:flutter/foundation.dart';

import 'package:ecommerce/core/constants/app_config.dart';
import 'package:ecommerce/core/constants/so_messages.dart';
import 'package:ecommerce/core/utils/formatters.dart';
import 'package:ecommerce/features/products/data/models/product.dart';
import 'package:ecommerce/features/products/data/models/review.dart';
import 'package:ecommerce/features/products/domain/repositories/product_repository.dart';
import 'package:ecommerce/features/products/domain/usecases/review_usecases.dart';

/// Product page state: loading, options, related products and the cart request.
class ProductDetailViewModel extends ChangeNotifier {
  ProductDetailViewModel({
    required ProductUseCases products,
    required ReviewUseCases reviews,
    required this.productId,
    Product? initial,
  })  : _products = products,
        _reviews = reviews,
        product = initial,
        loading = initial == null;

  final ProductUseCases _products;
  final ReviewUseCases _reviews;
  final int productId;

  Product? product;
  List<Product> related = [];
  Review? myReview;
  ProductVariant? variant;
  int quantity = 1;
  bool loading;
  String? error;
  bool _gone = false;

  @override
  void dispose() {
    _gone = true;
    super.dispose();
  }

  @override
  void notifyListeners() {
    if (!_gone) super.notifyListeners();
  }

  double get basePrice => variant?.price ?? product!.price;

  int get maxQuantity {
    final current = product!;
    final stock = variant == null
        ? current.stockQuantity
        : (variant!.stockQuantity < current.stockQuantity ? variant!.stockQuantity : current.stockQuantity);
    return stock < 1 ? 1 : stock;
  }

  /// Null when the product can be added. Otherwise a message for the customer.
  String? get addBlocker {
    final current = product;
    if (current == null) return So.of('Product is not ready');
    if (current.variants.isNotEmpty && variant == null) return So.chooseOption;
    return null;
  }

  Future<void> load({bool force = false}) async {
    if (product == null || force) {
      loading = true;
      error = null;
      notifyListeners();
    }
    try {
      final productFuture = _products.get(productId, force: force);
      final mineFuture = _reviews.mine();
      final loaded = await productFuture;
      var mine = const <Review>[];
      try {
        mine = await mineFuture;
      } catch (_) {}
      product = loaded;
      myReview = mine.where((review) => review.productId == loaded.id).firstOrNull;
      if (variant != null) {
        variant = loaded.variants.where((item) => item.id == variant!.id).firstOrNull;
      }
      error = null;
      loading = false;
      notifyListeners();
      await _loadRelated(loaded);
    } catch (e) {
      if (product == null) error = So.of(e);
      loading = false;
      notifyListeners();
    }
  }

  Future<void> _loadRelated(Product current) async {
    final categoryId = current.categoryId;
    if (categoryId == null) {
      related = [];
      notifyListeners();
      return;
    }
    try {
      final page = await _products.list(categoryId: categoryId, limit: 12);
      related = [for (final item in page.items) if (item.id != current.id && item.inStock) item];
    } catch (_) {
      related = [];
    }
    notifyListeners();
  }

  void setQuantity(int value) {
    quantity = value;
    notifyListeners();
  }

  void selectVariant(ProductVariant next) {
    variant = next;
    quantity = 1;
    notifyListeners();
  }

  String shareText(String company) {
    final current = product!;
    final price = Fmt.money(current.discounted(basePrice));
    final image = AppConfig.imageUrl(current.imageUrl);
    return '${current.name} — $price\n${current.shortDescription ?? ''}\n${image ?? ''}\n\nAvailable at $company';
  }
}
