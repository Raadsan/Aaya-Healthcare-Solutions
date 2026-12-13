import 'package:ecommerce/core/utils/json_utils.dart';

class DeliveryZoneOption {
  DeliveryZoneOption({required this.id, required this.name, required this.kind, required this.price});

  final int id;
  final String name;
  final String kind;
  final double price;

  factory DeliveryZoneOption.fromJson(Map<String, dynamic> json) => DeliveryZoneOption(
        id: asInt(json['id']),
        name: asString(json['name']),
        kind: asString(json['kind']),
        price: asDouble(json['price']),
      );
}

class DeliveryQuote {
  DeliveryQuote({
    required this.zones,
    required this.pickupEnabled,
    this.pickupPrice = 0,
    required this.outsideTitle,
    required this.outsideMessage,
  });

  final List<DeliveryZoneOption> zones;
  final bool pickupEnabled;
  final double pickupPrice;
  final String outsideTitle;
  final String outsideMessage;

  bool get pickupFree => pickupPrice <= 0;
  bool get hasHome => zones.isNotEmpty;

  factory DeliveryQuote.fromJson(Map<String, dynamic> json) {
    final pickup = asMap(json['pickup']);
    final outside = asMap(json['outside']);
    return DeliveryQuote(
      zones: asList(json['zones'], DeliveryZoneOption.fromJson),
      pickupEnabled: asBool(pickup['enabled']),
      pickupPrice: asDouble(pickup['price']),
      outsideTitle: asString(outside['title'], 'Adminka ayaa idin la soo hadlayaa'),
      outsideMessage: asString(outside['message']),
    );
  }
}
