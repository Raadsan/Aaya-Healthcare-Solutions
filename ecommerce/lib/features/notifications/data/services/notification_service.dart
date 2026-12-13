import 'package:ecommerce/core/network/paged.dart';
import 'package:ecommerce/core/utils/json_utils.dart';
import 'package:ecommerce/features/notifications/data/models/app_notification.dart';

import 'package:ecommerce/core/network/api_client.dart';

ApiClient get _api => ApiClient.instance;

class NotificationService {
  static Future<Paged<AppNotification>> list({int page = 1, int limit = 20}) async {
    final res = await _api.get('/notifications', query: {'page': page, 'limit': limit});
    return Paged(asList(res.data, AppNotification.fromJson), PageMeta.fromJson(res.meta));
  }

  static Future<int> unreadCount() async {
    final res = await _api.get('/notifications', query: {'page': 1, 'limit': 1, 'isRead': 'false'});
    return asInt(res.meta?['unread']);
  }

  static Future<void> markRead(int id) => _api.put('/notifications/$id/read');
  static Future<void> markAllRead() => _api.put('/notifications/read-all');
}
