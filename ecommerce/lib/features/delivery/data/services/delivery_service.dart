import 'package:ecommerce/core/network/paged.dart';
import 'package:ecommerce/core/utils/json_utils.dart';
import 'package:ecommerce/features/delivery/data/models/delivery_assignment.dart';

import 'package:ecommerce/core/network/api_client.dart';

ApiClient get _api => ApiClient.instance;

class DeliveryService {
  /// [status]: waiting | assigned | picked_up | on_the_way | delivered | failed | return
  static Future<Paged<DeliveryAssignment>> assignments({int page = 1, int limit = 10, String? status}) async {
    final res = await _api.get('/deliveries/assignments', query: {'page': page, 'limit': limit, 'status': status});
    return Paged(asList(res.data, DeliveryAssignment.fromJson), PageMeta.fromJson(res.meta));
  }

  static Future<int> count({String? status}) async => (await assignments(limit: 1, status: status)).meta.total;

  static Future<DeliveryAssignment> updateStatus(int id, String status, {String? notes, String? failureReason}) async =>
      DeliveryAssignment.fromJson((await _api.put('/deliveries/assignments/$id/status', body: {
        'status': status,
        if (notes != null && notes.isNotEmpty) 'notes': notes,
        if (failureReason != null && failureReason.isNotEmpty) 'failureReason': failureReason,
      }))
          .map);
}
