import 'package:ecommerce/core/network/paged.dart';
import 'package:ecommerce/features/delivery/data/models/delivery_assignment.dart';
import 'package:ecommerce/features/delivery/data/services/delivery_service.dart';

class DeliveryUseCases {
  Future<Paged<DeliveryAssignment>> assignments({int page = 1, int limit = 10, String? status}) =>
      DeliveryService.assignments(page: page, limit: limit, status: status);

  Future<int> count({String? status}) => DeliveryService.count(status: status);

  Future<DeliveryAssignment> updateStatus(int id, String status, {String? notes, String? failureReason}) =>
      DeliveryService.updateStatus(id, status, notes: notes, failureReason: failureReason);
}
