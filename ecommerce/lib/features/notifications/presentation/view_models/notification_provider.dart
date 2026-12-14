import 'package:flutter/foundation.dart';

import 'package:ecommerce/core/network/paged.dart';
import 'package:ecommerce/core/push/fcm_service.dart';
import 'package:ecommerce/features/notifications/data/models/app_notification.dart';
import 'package:ecommerce/features/notifications/domain/usecases/notification_usecases.dart';

class NotificationProvider extends ChangeNotifier {
  NotificationProvider(this._notifications);
  final NotificationUseCases _notifications;

  int unread = 0;
  List<AppNotification> items = [];
  PageMeta? meta;
  bool loading = true;
  bool loadingMore = false;
  String? error;

  Future<void> saveToken() => FcmService.saveToken();

  Future<void> refreshCount() async {
    try {
      unread = await _notifications.unreadCount();
      notifyListeners();
    } catch (_) {}
  }

  void setUnread(int value) {
    unread = value < 0 ? 0 : value;
    notifyListeners();
  }

  /// Cached rows stay on screen; shimmer only on the first empty load.
  Future<void> load({bool force = false}) async {
    if (items.isEmpty) {
      loading = true;
      error = null;
      notifyListeners();
    }
    try {
      final page = await _notifications.list();
      items = page.items;
      meta = page.meta;
      unread = (page.meta.extra['unread'] as num?)?.toInt() ?? unread;
      error = null;
    } catch (e) {
      if (items.isEmpty) error = e.toString();
    }
    loading = false;
    notifyListeners();
  }

  Future<void> loadMore() async {
    if (loading || loadingMore || !(meta?.hasMore ?? false)) return;
    loadingMore = true;
    notifyListeners();
    try {
      final page = await _notifications.list(page: meta!.page + 1);
      items = [...items, ...page.items];
      meta = page.meta;
    } catch (_) {}
    loadingMore = false;
    notifyListeners();
  }

  Future<void> markRead(int id) async {
    final index = items.indexWhere((item) => item.id == id);
    if (index < 0) return;
    if (!items[index].isRead) {
      items[index] = items[index].markedRead();
      unread = unread - 1 < 0 ? 0 : unread - 1;
      notifyListeners();
      _notifications.markRead(id).catchError((_) {});
    }
  }

  Future<void> markAllRead() async {
    await _notifications.markAllRead();
    items = [for (final item in items) item.markedRead()];
    unread = 0;
    notifyListeners();
  }
}
