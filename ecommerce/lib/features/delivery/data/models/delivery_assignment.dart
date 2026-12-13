import 'package:ecommerce/core/utils/json_utils.dart';

class DeliveryAssignment {
  DeliveryAssignment({
    required this.id,
    required this.orderId,
    required this.orderNumber,
    required this.orderStatus,
    required this.orderTotal,
    required this.status,
    this.customerName,
    this.customerPhone,
    this.recipientName,
    this.recipientPhone,
    this.deliveryAddress,
    this.notes,
    this.failureReason,
    this.assignedAt,
    this.pickedUpAt,
    this.deliveredAt,
    this.scheduledPickupAt,
  });

  final int id;
  final int orderId;
  final String orderNumber;
  final String orderStatus;
  final double orderTotal;
  final String status;
  final String? customerName;
  final String? customerPhone;
  final String? recipientName;
  final String? recipientPhone;
  final String? deliveryAddress;
  final String? notes;
  final String? failureReason;
  final DateTime? assignedAt;
  final DateTime? pickedUpAt;
  final DateTime? deliveredAt;
  final DateTime? scheduledPickupAt;

  bool get isActive => const ['waiting', 'assigned', 'picked_up', 'on_the_way'].contains(status);

  String get contactName => recipientName ?? customerName ?? 'Customer';
  String? get contactPhone => recipientPhone ?? customerPhone;

  factory DeliveryAssignment.fromJson(Map<String, dynamic> json) {
    final order = asMap(json['order']);
    final customer = asMap(order['customer']);
    return DeliveryAssignment(
      id: asInt(json['id']),
      orderId: asInt(json['orderId']),
      orderNumber: asString(order['orderNumber']),
      orderStatus: asString(order['status']),
      orderTotal: asDouble(order['total']),
      status: asString(json['status'], 'assigned'),
      customerName: asStringOrNull(customer['name']),
      customerPhone: asStringOrNull(customer['phone']),
      recipientName: asStringOrNull(json['recipientName']),
      recipientPhone: asStringOrNull(json['recipientPhone']),
      deliveryAddress: asStringOrNull(json['deliveryAddress']),
      notes: asStringOrNull(json['notes']),
      failureReason: asStringOrNull(json['failureReason']),
      assignedAt: asDate(json['assignedAt']),
      pickedUpAt: asDate(json['pickedUpAt']),
      deliveredAt: asDate(json['deliveredAt']),
      scheduledPickupAt: asDate(json['scheduledPickupAt']),
    );
  }
}
