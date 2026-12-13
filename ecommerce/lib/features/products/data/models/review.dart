import 'package:ecommerce/core/utils/json_utils.dart';

class Review {
  Review({
    required this.id,
    required this.productId,
    required this.customerId,
    required this.rating,
    this.title,
    this.comment,
    this.customerName,
    this.productName,
    this.productImage,
    this.createdAt,
  });

  final int id;
  final int productId;
  final int customerId;
  final int rating;
  final String? title;
  final String? comment;
  final String? customerName;
  final String? productName;
  final String? productImage;
  final DateTime? createdAt;

  factory Review.fromJson(Map<String, dynamic> json) {
    final customer = asMap(json['customer']);
    final product = asMap(json['product']);
    return Review(
      id: asInt(json['id']),
      productId: asInt(json['productId']),
      customerId: asInt(json['customerId']),
      rating: asInt(json['rating']),
      title: asStringOrNull(json['title']),
      comment: asStringOrNull(json['comment']),
      customerName: asStringOrNull(customer['name']),
      productName: asStringOrNull(product['name']),
      productImage: asStringOrNull(product['imageUrl']),
      createdAt: asDate(json['createdAt']),
    );
  }
}
