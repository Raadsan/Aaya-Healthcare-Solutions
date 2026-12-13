import 'package:ecommerce/core/network/paged.dart';
import 'package:ecommerce/features/notifications/data/models/app_notification.dart';
import 'package:ecommerce/features/notifications/data/services/notification_service.dart';

class NotificationUseCases {
  Future<Paged<AppNotification>> list({int page = 1, int limit = 20}) => NotificationService.list(page: page, limit: limit);
  Future<int> unreadCount() => NotificationService.unreadCount();
  Future<void> markRead(int id) => NotificationService.markRead(id);
  Future<void> markAllRead() => NotificationService.markAllRead();
}
