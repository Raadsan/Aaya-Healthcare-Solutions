import 'package:ecommerce/core/utils/json_utils.dart';
import 'package:ecommerce/features/checkout/data/models/address.dart';

class OrderItem {
  OrderItem({
    required this.id,
    this.productId,
    required this.productName,
    required this.quantity,
    required this.unitPrice,
    required this.discountPercent,
    required this.lineTotal,
  });

  final int id;
  final int? productId;
  final String productName;
  final int quantity;
  final double unitPrice;
  final double discountPercent;
  final double lineTotal;

  factory OrderItem.fromJson(Map<String, dynamic> json) => OrderItem(
        id: asInt(json['id']),
        productId: asIntOrNull(json['productId']),
        productName: asString(json['productName']),
        quantity: asInt(json['quantity'], 1),
        unitPrice: asDouble(json['unitPrice']),
        discountPercent: asDouble(json['discountPercent']),
        lineTotal: asDouble(json['lineTotal']),
      );
}

class OrderDelivery {
  OrderDelivery({
    required this.status,
    this.assignedAt,
    this.pickedUpAt,
    this.deliveredAt,
    this.failureReason,
    this.driverName,
    this.driverPhone,
    this.vehicle,
  });

  final String status;
  final DateTime? assignedAt;
  final DateTime? pickedUpAt;
  final DateTime? deliveredAt;
  final String? failureReason;
  final String? driverName;
  final String? driverPhone;
  final String? vehicle;

  factory OrderDelivery.fromJson(Map<String, dynamic> json) {
    final driver = asMap(json['driver']);
    final user = asMap(driver['user']);
    final vehicle = [driver['vehicleType'], driver['plateNumber']]
        .where((v) => v != null && '$v'.isNotEmpty)
        .join(' · ');
    return OrderDelivery(
      status: asString(json['status']),
      assignedAt: asDate(json['assignedAt']),
      pickedUpAt: asDate(json['pickedUpAt']),
      deliveredAt: asDate(json['deliveredAt']),
      failureReason: asStringOrNull(json['failureReason']),
      driverName: asStringOrNull(user['fullName']),
      driverPhone: asStringOrNull(user['phone']),
      vehicle: vehicle.isEmpty ? null : vehicle,
    );
  }
}

class Order {
  Order({
    required this.id,
    required this.orderNumber,
    required this.status,
    required this.subtotal,
    required this.discountAmount,
    required this.taxAmount,
    required this.total,
    this.paymentMethod,
    this.deliveryMethod,
    this.deliveryFee = 0,
    this.deliveryZone,
    this.note,
    this.rating,
    this.ratingComment,
    this.createdAt,
    this.items = const [],
    this.address,
    this.delivery,
    this.isPaid = false,
  });

  final int id;
  final String orderNumber;
  final String status;
  final double subtotal;
  final double discountAmount;
  final double taxAmount;
  final double total;
  final String? paymentMethod;
  final String? deliveryMethod;
  final double deliveryFee;
  final String? deliveryZone;
  final String? note;
  final int? rating;
  final String? ratingComment;
  final DateTime? createdAt;
  final List<OrderItem> items;
  final Address? address;
  final OrderDelivery? delivery;
  final bool isPaid;

  bool get canCancel => status == 'pending';
  bool get canRate => status != 'pending' && status != 'reject';
  bool get canPay => !isPaid && (status == 'pending' || status == 'process');
  int get itemCount => items.fold(0, (sum, i) => sum + i.quantity);

  factory Order.fromJson(Map<String, dynamic> json) {
    final payments = json['payments'];
    final paid = payments is List &&
        payments.whereType<Map>().any((p) => '${p['status']}'.toUpperCase() == 'SUCCESS');
    return Order(
      id: asInt(json['id']),
      orderNumber: asString(json['orderNumber']),
      status: asString(json['status'], 'pending'),
      subtotal: asDouble(json['subtotal']),
      discountAmount: asDouble(json['discountAmount']),
      taxAmount: asDouble(json['taxAmount']),
      total: asDouble(json['total']),
      paymentMethod: asStringOrNull(json['paymentMethod']),
      deliveryMethod: asStringOrNull(json['deliveryMethod']),
      deliveryFee: asDouble(json['deliveryFee']),
      deliveryZone: asStringOrNull(json['deliveryZone']),
      note: asStringOrNull(json['note']),
      rating: asIntOrNull(json['rating']),
      ratingComment: asStringOrNull(json['ratingComment']),
      createdAt: asDate(json['createdAt']),
      items: asList(json['items'], OrderItem.fromJson),
      address: json['address'] is Map ? Address.fromJson(asMap(json['address'])) : null,
      delivery: json['delivery'] is Map ? OrderDelivery.fromJson(asMap(json['delivery'])) : null,
      isPaid: paid,
    );
  }
}
