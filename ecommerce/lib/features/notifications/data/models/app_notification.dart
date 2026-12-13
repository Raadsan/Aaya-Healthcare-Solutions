import 'package:ecommerce/core/utils/json_utils.dart';

class AppNotification {
  AppNotification({
    required this.id,
    required this.title,
    required this.message,
    required this.type,
    this.entityType,
    this.entityId,
    required this.isRead,
    this.createdAt,
  });

  final int id;
  final String title;
  final String message;
  final String type;
  final String? entityType;
  final int? entityId;
  final bool isRead;
  final DateTime? createdAt;

  factory AppNotification.fromJson(Map<String, dynamic> json) => AppNotification(
        id: asInt(json['id']),
        title: asString(json['title']),
        message: asString(json['message']),
        type: asString(json['type']),
        entityType: asStringOrNull(json['entityType']),
        entityId: asIntOrNull(json['entityId']),
        isRead: asBool(json['isRead']),
        createdAt: asDate(json['createdAt']),
      );

  AppNotification markedRead() => AppNotification(
        id: id,
        title: title,
        message: message,
        type: type,
        entityType: entityType,
        entityId: entityId,
        isRead: true,
        createdAt: createdAt,
      );
}
