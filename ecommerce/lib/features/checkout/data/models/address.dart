import 'package:ecommerce/core/utils/json_utils.dart';

class Address {
  Address({
    required this.id,
    required this.name,
    this.city,
    required this.district,
    required this.street,
    required this.phone,
    this.isDefault = false,
  });

  final int id;
  final String name;
  final String? city;
  final String district;
  final String street;
  final String phone;
  final bool isDefault;

  String get fullAddress => [street, district, if (city != null && city!.isNotEmpty) city].join(', ');

  factory Address.fromJson(Map<String, dynamic> json) => Address(
        id: asInt(json['id']),
        name: asString(json['name']),
        city: asStringOrNull(json['city']),
        district: asString(json['district']),
        street: asString(json['street']),
        phone: asString(json['phone']),
        isDefault: asBool(json['isDefault']),
      );
}
