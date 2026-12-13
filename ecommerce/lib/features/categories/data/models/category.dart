import 'package:ecommerce/core/utils/json_utils.dart';

class Category {
  Category({
    required this.id,
    required this.name,
    required this.slug,
    this.description,
    this.imageUrl,
    this.subcategories = const [],
  });

  final int id;
  final String name;
  final String slug;
  final String? description;
  final String? imageUrl;
  final List<Subcategory> subcategories;

  factory Category.fromJson(Map<String, dynamic> json) => Category(
        id: asInt(json['id']),
        name: asString(json['name']),
        slug: asString(json['slug']),
        description: asStringOrNull(json['description']),
        imageUrl: asStringOrNull(json['imageUrl']),
        subcategories: asList(json['subcategories'], Subcategory.fromJson)
            .where((s) => s.isActive)
            .toList(),
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'slug': slug,
        'description': description,
        'imageUrl': imageUrl,
        'subcategories': [
          for (final s in subcategories) {'id': s.id, 'name': s.name, 'imageUrl': s.imageUrl, 'isActive': s.isActive},
        ],
      };
}

class Subcategory {
  Subcategory({required this.id, required this.name, this.imageUrl, this.isActive = true});

  final int id;
  final String name;
  final String? imageUrl;
  final bool isActive;

  factory Subcategory.fromJson(Map<String, dynamic> json) => Subcategory(
        id: asInt(json['id']),
        name: asString(json['name']),
        imageUrl: asStringOrNull(json['imageUrl']),
        isActive: asBool(json['isActive'], true),
      );
}
