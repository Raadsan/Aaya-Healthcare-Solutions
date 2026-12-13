import 'package:ecommerce/core/utils/json_utils.dart';
import 'package:ecommerce/features/products/data/models/review.dart';

class ProductVariant {
  ProductVariant({required this.id, required this.name, this.price, this.stockQuantity = 0});

  final int id;
  final String name;
  final double? price;
  final int stockQuantity;

  factory ProductVariant.fromJson(Map<String, dynamic> json) => ProductVariant(
        id: asInt(json['id']),
        name: asString(json['name']),
        price: asDoubleOrNull(json['price']),
        stockQuantity: asInt(json['stockQuantity']),
      );
}

class Product {
  Product({
    required this.id,
    required this.name,
    required this.slug,
    required this.price,
    this.description,
    this.shortDescription,
    this.brand,
    this.compareAtPrice,
    this.discountPercent = 0,
    this.imageUrl,
    this.images = const [],
    this.variants = const [],
    this.isFeatured = false,
    this.isActive = true,
    this.stockQuantity = 0,
    this.categoryId,
    this.subcategoryId,
    this.categoryName,
    this.ratingAverage = 0,
    this.ratingCount = 0,
    this.reviews = const [],
    this.sku,
  });

  final int id;
  final String name;
  final String slug;
  final double price;
  final String? description;
  final String? shortDescription;
  final String? brand;
  final double? compareAtPrice;
  final double discountPercent;
  final String? imageUrl;
  final List<String> images;
  final List<ProductVariant> variants;
  final bool isFeatured;
  final bool isActive;
  final int stockQuantity;
  final int? categoryId;
  final int? subcategoryId;
  final String? categoryName;
  final double ratingAverage;
  final int ratingCount;
  final List<Review> reviews;
  final String? sku;

  bool get hasDiscount => discountPercent > 0;
  bool get inStock => stockQuantity > 0;

  /// One-line text for cards: short description, then a cleaned description.
  /// Slug/name copies are skipped so "cough-medicine" does not stand in for a blurb.
  String get blurb {
    final short = (shortDescription ?? '').trim();
    final body = fullDescription;
    if (_usable(short)) return short;
    if (_usable(body)) return body;
    return '';
  }

  /// Full cleaned description for the product page.
  String get fullDescription {
    final body = (description ?? '')
        .replaceAll(RegExp(r'<[^>]*>'), ' ')
        .replaceAll(RegExp(r'\s+'), ' ')
        .trim();
    return _usable(body) ? body : '';
  }

  bool _usable(String value) {
    if (value.isEmpty) return false;
    final lower = value.toLowerCase();
    return lower != slug.toLowerCase() && lower != name.toLowerCase();
  }

  /// Price after the active product discount, for a given base price.
  double discounted(double base) => hasDiscount ? base * (1 - discountPercent / 100) : base;

  double get finalPrice => discounted(price);

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'slug': slug,
        'price': price,
        'description': description,
        'shortDescription': shortDescription,
        'brand': brand,
        'compareAtPrice': compareAtPrice,
        'discountValue': discountPercent,
        'imageUrl': imageUrl,
        'images': [for (final url in images) {'url': url}],
        'variants': [
          for (final v in variants) {'id': v.id, 'name': v.name, 'price': v.price, 'stockQuantity': v.stockQuantity},
        ],
        'isFeatured': isFeatured,
        'isActive': isActive,
        'stockQuantity': stockQuantity,
        'categoryId': categoryId,
        'subcategoryId': subcategoryId,
        'category': {'name': categoryName},
        'ratingAverage': ratingAverage,
        'ratingCount': ratingCount,
        'sku': sku,
      };

  /// Price to show crossed out, if any.
  double? get oldPrice {
    if (hasDiscount) return price;
    if (compareAtPrice != null && compareAtPrice! > price) return compareAtPrice;
    return null;
  }

  /// All images, main one first, without duplicates.
  List<String> get gallery {
    final list = <String>[];
    if (imageUrl != null) list.add(imageUrl!);
    for (final url in images) {
      if (!list.contains(url)) list.add(url);
    }
    return list;
  }

  factory Product.fromJson(Map<String, dynamic> json) {
    // The active discount lives in `discounts[0].percent`; `discountValue` mirrors it.
    final discounts = json['discounts'];
    double percent = asDouble(json['discountValue']);
    if (discounts is List && discounts.isNotEmpty) {
      percent = asDouble(asMap(discounts.first)['percent'], percent);
    }
    final category = asMap(json['category']);
    final subcategory = json['subcategory'] is Map ? asMap(json['subcategory']) : null;
    final images = json['images'] is List
        ? (json['images'] as List)
            .whereType<Map>()
            .map((e) => asString(e['url']))
            .where((u) => u.isNotEmpty)
            .toList()
        : <String>[];

    return Product(
      id: asInt(json['id']),
      name: asString(json['name']),
      slug: asString(json['slug']),
      price: asDouble(json['price']),
      description: asStringOrNull(json['description']),
      shortDescription: asStringOrNull(json['shortDescription']),
      brand: asStringOrNull(json['brand']),
      compareAtPrice: asDoubleOrNull(json['compareAtPrice']),
      discountPercent: percent,
      imageUrl: asStringOrNull(json['imageUrl']),
      images: images,
      variants: asList(json['variants'], ProductVariant.fromJson),
      isFeatured: asBool(json['isFeatured']),
      isActive: asBool(json['isActive'], true),
      stockQuantity: asInt(json['stockQuantity'] ?? json['warehouseStock']),
      categoryId: asIntOrNull(json['categoryId']),
      subcategoryId: asIntOrNull(json['subcategoryId']) ?? (subcategory == null ? null : asIntOrNull(subcategory['id'])),
      categoryName: asStringOrNull(category['name']),
      ratingAverage: asDouble(json['ratingAverage']),
      ratingCount: asInt(json['ratingCount']),
      reviews: asList(json['reviews'], Review.fromJson),
      sku: asStringOrNull(json['sku']),
    );
  }
}
