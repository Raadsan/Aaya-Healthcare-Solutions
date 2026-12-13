import 'package:ecommerce/core/utils/json_utils.dart';

class PaymentProvider {
  PaymentProvider({required this.code, required this.name, required this.shortName});

  final String code;
  final String name;
  final String shortName;

  factory PaymentProvider.fromJson(Map<String, dynamic> json) => PaymentProvider(
        code: asString(json['code']),
        name: asString(json['name']),
        shortName: asString(json['shortName'] ?? json['name']),
      );
}
