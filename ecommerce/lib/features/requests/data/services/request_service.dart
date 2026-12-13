import 'package:image_picker/image_picker.dart';

import 'package:ecommerce/core/utils/json_utils.dart';
import 'package:ecommerce/features/requests/data/models/customer_request.dart';

import 'package:ecommerce/core/network/api_client.dart';

ApiClient get _api => ApiClient.instance;

class RequestService {
  static Future<List<CustomerRequest>> mine() async =>
      asList((await _api.get('/customer-requests/mine')).data, CustomerRequest.fromJson);

  static Future<CustomerRequest> create({
    required List<XFile> images,
    required String description,
  }) async {
    final res = await _api.multipart('POST', '/customer-requests', fields: {
      'description': description,
    }, files: [
      for (final image in images) UploadFile('images', image),
    ]);
    return CustomerRequest.fromJson(res.map);
  }

  static Future<void> delete(int id) => _api.delete('/customer-requests/$id');
}
