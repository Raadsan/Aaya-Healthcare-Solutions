import 'package:ecommerce/core/utils/json_utils.dart';

class CartItem {
  CartItem({
    required this.id,
    required this.productId,
    this.variantId,
    required this.quantity,
    required this.productName,
    this.productImage,
    this.variantName,
    required this.unitPrice,
    required this.discountPercent,
    required this.lineTotal,
  });

  final int id;
  final int productId;
  final int? variantId;
  final int quantity;
  final String productName;
  final String? productImage;
  final String? variantName;
  final double unitPrice;
  final double discountPercent;
  final double lineTotal;

  CartItem copy({int? id, int? quantity}) {
    final nextQty = quantity ?? this.quantity;
    return CartItem(
      id: id ?? this.id,
      productId: productId,
      variantId: variantId,
      quantity: nextQty,
      productName: productName,
      productImage: productImage,
      variantName: variantName,
      unitPrice: unitPrice,
      discountPercent: discountPercent,
      lineTotal: unitPrice * (1 - discountPercent / 100) * nextQty,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'productId': productId,
        'variantId': variantId,
        'quantity': quantity,
        'unitPrice': unitPrice,
        'discountPercent': discountPercent,
        'lineTotal': lineTotal,
        'product': {'name': productName, 'imageUrl': productImage},
        if (variantName != null) 'variant': {'name': variantName},
      };

  factory CartItem.fromJson(Map<String, dynamic> json) {
    final product = asMap(json['product']);
    final variant = json['variant'] is Map ? asMap(json['variant']) : null;
    return CartItem(
      id: asInt(json['id']),
      productId: asInt(json['productId']),
      variantId: asIntOrNull(json['variantId']),
      quantity: asInt(json['quantity'], 1),
      productName: asString(product['name']),
      productImage: asStringOrNull(product['imageUrl']),
      variantName: variant == null ? null : asStringOrNull(variant['name']),
      unitPrice: asDouble(json['unitPrice'] ?? product['price']),
      discountPercent: asDouble(json['discountPercent']),
      lineTotal: asDouble(json['lineTotal']),
    );
  }
}

class Cart {
  Cart({this.items = const [], this.itemCount = 0, this.subtotal = 0, this.total = 0});

  final List<CartItem> items;
  final int itemCount;
  final double subtotal;
  final double total;

  double get savings => subtotal - total;
  bool get isEmpty => items.isEmpty;

  factory Cart.fromItems(List<CartItem> items) {
    final count = items.fold<int>(0, (sum, item) => sum + item.quantity);
    final sub = items.fold<double>(0, (sum, item) => sum + item.unitPrice * item.quantity);
    final sumTotal = items.fold<double>(0, (sum, item) => sum + item.lineTotal);
    return Cart(items: items, itemCount: count, subtotal: sub, total: sumTotal);
  }

  Map<String, dynamic> toJson() => {
        'items': [for (final item in items) item.toJson()],
        'itemCount': itemCount,
        'subtotal': subtotal,
        'total': total,
      };

  factory Cart.fromJson(Map<String, dynamic> json) => Cart(
        items: asList(json['items'], CartItem.fromJson),
        itemCount: asInt(json['itemCount']),
        subtotal: asDouble(json['subtotal']),
        total: asDouble(json['total']),
      );
}
