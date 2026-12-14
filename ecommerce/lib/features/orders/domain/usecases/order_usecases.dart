import 'package:ecommerce/core/cache/memory_cache.dart';
import 'package:ecommerce/core/network/paged.dart';
import 'package:ecommerce/features/orders/data/models/order.dart';
import 'package:ecommerce/features/orders/data/services/order_service.dart';

class OrderUseCases {
  OrderUseCases(this.cache);
  final MemoryCache cache;

  Future<Paged<Order>> list({int page = 1, int limit = 10, String? status}) =>
      OrderService.list(page: page, limit: limit, status: status);

  Future<Order> get(int id) => OrderService.get(id);
  Future<Order> place({
    int? addressId,
    String? note,
    String? discountCode,
    String deliveryMethod = 'home',
    String paymentMethod = 'evc',
    String? payerPhone,
    int? zoneId,
    List<int> itemIds = const [],
  }) async {
    final order = await OrderService.place(
      addressId: addressId,
      note: note,
      discountCode: discountCode,
      deliveryMethod: deliveryMethod,
      paymentMethod: paymentMethod,
      payerPhone: payerPhone,
      zoneId: zoneId,
      itemIds: itemIds,
    );
    cache.dropPrefix('orders:');
    return order;
  }

  Future<Order> cancel(int id) async {
    final order = await OrderService.cancel(id);
    cache.dropPrefix('orders:');
    return order;
  }

  Future<Order> rate(int id, int rating, String? comment) => OrderService.rate(id, rating, comment);

  void invalidate() => cache.dropPrefix('orders:');
}
