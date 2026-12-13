import 'package:ecommerce/core/utils/json_utils.dart';
import 'package:ecommerce/features/checkout/data/models/payment_provider.dart';

import 'package:ecommerce/core/network/api_client.dart';

ApiClient get _api => ApiClient.instance;

class PaymentService {
  static Future<List<PaymentProvider>> providers() async =>
      asList((await _api.get('/payments/providers')).data, PaymentProvider.fromJson);

  static Future<String> pay({required int orderId, required String provider, required String phone}) async {
    final res = await _api.post('/payments/pay', body: {'orderId': orderId, 'provider': provider, 'phone': phone});
    return res.message;
  }
}
