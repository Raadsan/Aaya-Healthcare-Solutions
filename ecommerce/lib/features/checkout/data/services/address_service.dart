import 'package:ecommerce/core/utils/json_utils.dart';
import 'package:ecommerce/features/checkout/data/models/address.dart';

import 'package:ecommerce/core/network/api_client.dart';

ApiClient get _api => ApiClient.instance;

class AddressService {
  static Future<List<Address>> list() async => asList((await _api.get('/addresses')).data, Address.fromJson);

  static Future<Address> save({
    int? id,
    required String name,
    String? city,
    required String district,
    required String street,
    required String phone,
    bool isDefault = false,
  }) async {
    final body = {
      'name': name,
      'city': city ?? '',
      'district': district,
      'street': street,
      'phone': phone,
      'isDefault': isDefault,
    };
    final res = id == null ? await _api.post('/addresses', body: body) : await _api.put('/addresses/$id', body: body);
    return Address.fromJson(res.map);
  }

  static Future<void> delete(int id) => _api.delete('/addresses/$id');
}
