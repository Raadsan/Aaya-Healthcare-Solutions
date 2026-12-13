import 'package:ecommerce/core/utils/json_utils.dart';
import 'package:ecommerce/features/home/data/models/advertisement.dart';

import 'package:ecommerce/core/network/api_client.dart';

ApiClient get _api => ApiClient.instance;

class AdvertisementService {
  static Future<List<Advertisement>> list() async {
    final res = await _api.get('/advertisements', query: {'current': 'true', 'limit': 10});
    return asList(res.data, Advertisement.fromJson);
  }
}
