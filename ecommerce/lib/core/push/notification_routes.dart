import 'package:flutter/material.dart';

import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/features/notifications/data/models/app_notification.dart';
import 'package:ecommerce/features/orders/presentation/screens/order_detail_screen.dart';
import 'package:ecommerce/features/products/presentation/screens/product_detail_screen.dart';
import 'package:ecommerce/features/requests/presentation/screens/requests_screen.dart';

void openNotificationFromPayload(BuildContext context, Map<String, dynamic> data) {
  final type = '${data['entityType'] ?? ''} ${data['type'] ?? ''}'.toLowerCase();
  final id = int.tryParse('${data['entityId'] ?? data['productId'] ?? data['orderId'] ?? ''}');
  if (type.contains('order') && id != null) {
    UI.push(context, OrderDetailScreen(orderId: id));
    return;
  }
  if (type.contains('product') && id != null) {
    UI.push(context, ProductDetailScreen(productId: id));
    return;
  }
  if (type.contains('request')) {
    UI.push(context, const RequestsScreen());
  }
}

void openNotificationRecord(BuildContext context, AppNotification n) {
  openNotificationFromPayload(context, {
    'type': n.type,
    'entityType': n.entityType ?? '',
    'entityId': n.entityId?.toString() ?? '',
  });
}
