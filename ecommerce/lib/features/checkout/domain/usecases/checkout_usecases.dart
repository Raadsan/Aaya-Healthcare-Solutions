import 'package:ecommerce/core/cache/memory_cache.dart';
import 'package:ecommerce/features/checkout/data/models/address.dart';
import 'package:ecommerce/features/checkout/data/models/payment_provider.dart';
import 'package:ecommerce/features/checkout/data/models/delivery_quote.dart';
import 'package:ecommerce/features/checkout/data/services/address_service.dart';
import 'package:ecommerce/features/checkout/data/services/delivery_option_service.dart';
import 'package:ecommerce/features/checkout/data/services/payment_service.dart';

class AddressUseCases {
  AddressUseCases(this.cache);
  final MemoryCache cache;
  static const key = 'addresses';

  List<Address>? peek() => cache.peek<List<Address>>(key);

  Future<List<Address>> list({bool force = false}) async {
    if (!force) {
      final hit = cache.fresh<List<Address>>(key);
      if (hit != null) return hit;
    }
    final list = await AddressService.list();
    cache.put(key, list, const Duration(minutes: 5));
    return list;
  }

  Future<Address> save({
    int? id,
    required String name,
    String? city,
    required String district,
    required String street,
    required String phone,
    bool isDefault = false,
  }) async {
    final saved = await AddressService.save(
      id: id,
      name: name,
      city: city,
      district: district,
      street: street,
      phone: phone,
      isDefault: isDefault,
    );
    cache.dropPrefix(key);
    return saved;
  }

  Future<void> delete(int id) async {
    await AddressService.delete(id);
    cache.dropPrefix(key);
  }
}

class DeliveryOptionUseCases {
  DeliveryOptionUseCases(this.cache);
  final MemoryCache cache;
  static const key = 'delivery-quote';

  DeliveryQuote? peek() => cache.peek<DeliveryQuote>(key);

  Future<DeliveryQuote> quote({bool force = false}) async {
    if (!force) {
      final hit = cache.fresh<DeliveryQuote>(key);
      if (hit != null) return hit;
    }
    final quote = await DeliveryOptionService.quote();
    cache.put(key, quote, const Duration(minutes: 5));
    return quote;
  }
}

class PaymentUseCases {
  PaymentUseCases(this.cache);
  final MemoryCache cache;
  static const key = 'payment-providers';

  List<PaymentProvider>? peek() => cache.peek<List<PaymentProvider>>(key);

  Future<List<PaymentProvider>> providers({bool force = false}) async {
    if (!force) {
      final hit = cache.fresh<List<PaymentProvider>>(key);
      if (hit != null) return hit;
    }
    final list = await PaymentService.providers();
    cache.put(key, list, const Duration(minutes: 15));
    return list;
  }

  Future<String> pay({required int orderId, required String provider, required String phone}) =>
      PaymentService.pay(orderId: orderId, provider: provider, phone: phone);
}
