import 'package:ecommerce/core/network/api_client.dart';
import 'package:ecommerce/features/checkout/data/models/delivery_quote.dart';

class DeliveryOptionService {
  static Future<DeliveryQuote> quote() async {
    final res = await ApiClient.instance.get('/deliveries/options');
    return DeliveryQuote.fromJson(res.map);
  }
}
