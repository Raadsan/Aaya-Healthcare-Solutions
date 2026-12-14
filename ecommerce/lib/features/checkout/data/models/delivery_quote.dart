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
    required this.homeEnabled,
    this.homePrice = 0,
    required this.homeTitle,
    required this.homeMessage,
    required this.pickupEnabled,
    this.pickupPrice = 0,
    required this.pickupTitle,
    required this.pickupMessage,
    required this.outsideEnabled,
    required this.outsideTitle,
    required this.outsideMessage,
  });

  final List<DeliveryZoneOption> zones;
  final bool homeEnabled;
  final double homePrice;
  final String homeTitle;
  final String homeMessage;
  final bool pickupEnabled;
  final double pickupPrice;
  final String pickupTitle;
  final String pickupMessage;
  final bool outsideEnabled;
  final String outsideTitle;
  final String outsideMessage;

  bool get pickupFree => pickupPrice <= 0;
  bool get hasHome => homeEnabled && zones.isNotEmpty;

  factory DeliveryQuote.fromJson(Map<String, dynamic> json) {
    final home = asMap(json['home']);
    final pickup = asMap(json['pickup']);
    final outside = asMap(json['outside']);
    final zones = asList(json['zones'], DeliveryZoneOption.fromJson);
    return DeliveryQuote(
      zones: zones,
      homeEnabled: home.isEmpty ? zones.isNotEmpty : asBool(home['enabled'], true),
      homePrice: asDouble(home['price'], zones.firstOrNull?.price ?? 0),
      homeTitle: asString(home['title'], 'Home Delivery'),
      homeMessage: asString(home['message'], 'Choose the district you want delivered to'),
      pickupEnabled: asBool(pickup['enabled']),
      pickupPrice: asDouble(pickup['price']),
      pickupTitle: asString(pickup['title'] ?? pickup['label'], 'Store Pickup'),
      pickupMessage: asString(pickup['message'], 'Collect from the store. No district needed.'),
      outsideEnabled: outside.isEmpty ? true : asBool(outside['enabled'], true),
      outsideTitle: asString(outside['title'], 'Adminka ayaa idin la soo hadlayaa'),
      outsideMessage: asString(outside['message']),
    );
  }
}
