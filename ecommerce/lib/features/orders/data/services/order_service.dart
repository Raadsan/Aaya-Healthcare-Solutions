import 'package:ecommerce/core/network/paged.dart';
import 'package:ecommerce/core/utils/json_utils.dart';
import 'package:ecommerce/features/orders/data/models/order.dart';

import 'package:ecommerce/core/network/api_client.dart';

ApiClient get _api => ApiClient.instance;

class OrderService {
  /// [status]: pending | process | confirm | reject | return (null = all).
  static Future<Paged<Order>> list({int page = 1, int limit = 10, String? status}) async {
    final res = await _api.get('/orders', query: {'page': page, 'limit': limit, 'status': status});
    return Paged(asList(res.data, Order.fromJson), PageMeta.fromJson(res.meta));
  }

  static Future<Order> get(int id) async => Order.fromJson((await _api.get('/orders/$id')).map);

  static Future<Order> place({
    int? addressId,
    String? note,
    String? discountCode,
    String deliveryMethod = 'home',
    String paymentMethod = 'evc',
    String? payerPhone,
    int? zoneId,
    List<int> itemIds = const [],
  }) async =>
      Order.fromJson((await _api.post('/orders', body: {
        if (addressId != null) 'addressId': addressId,
        'note': note ?? '',
        'deliveryMethod': deliveryMethod,
        'paymentMethod': paymentMethod,
        if (payerPhone != null && payerPhone.isNotEmpty) 'payerPhone': payerPhone,
        if (zoneId != null) 'zoneId': zoneId,
        if (itemIds.isNotEmpty) 'itemIds': itemIds,
        if (discountCode != null && discountCode.isNotEmpty) 'discountCode': discountCode,
      }))
          .map);

  static Future<Order> cancel(int id) async => Order.fromJson((await _api.post('/orders/$id/cancel')).map);

  static Future<Order> rate(int id, int rating, String? comment) async =>
      Order.fromJson((await _api.put('/orders/$id/rating', body: {'rating': rating, 'comment': comment ?? ''})).map);
}
