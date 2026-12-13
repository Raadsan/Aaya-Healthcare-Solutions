import 'dart:convert';

import 'package:ecommerce/core/utils/json_utils.dart';

class CustomerRequest {
  CustomerRequest({
    required this.id,
    required this.images,
    required this.imageSource,
    required this.description,
    this.notes,
    required this.status,
    this.adminNote,
    this.createdAt,
  });

  final int id;
  final List<String> images;
  final String imageSource;
  final String description;
  final String? notes;
  final String status;
  final String? adminNote;
  final DateTime? createdAt;

  bool get canDelete => status == 'pending';

  factory CustomerRequest.fromJson(Map<String, dynamic> json) {
    var images = <String>[];
    final raw = json['images'];
    if (raw is List) {
      images = raw.map((e) => '$e').toList();
    } else if (raw is String && raw.isNotEmpty) {
      try {
        final parsed = jsonDecode(raw);
        if (parsed is List) images = parsed.map((e) => '$e').toList();
      } catch (_) {}
    }
    final main = asStringOrNull(json['imageUrl']);
    if (images.isEmpty && main != null) images = [main];
    return CustomerRequest(
      id: asInt(json['id']),
      images: images,
      imageSource: asString(json['imageSource'], 'upload'),
      description: asString(json['description'] ?? json['notes']),
      notes: asStringOrNull(json['notes']),
      status: asString(json['status'], 'pending'),
      adminNote: asStringOrNull(json['adminNote']),
      createdAt: asDate(json['createdAt']),
    );
  }
}
