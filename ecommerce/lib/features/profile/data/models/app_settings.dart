import 'package:ecommerce/core/utils/json_utils.dart';

class AppSettings {
  AppSettings({
    required this.companyName,
    this.logoUrl,
    required this.primaryColor,
    required this.secondaryColor,
    this.address,
    this.phones = const [],
    this.footerMessage,
    this.email,
  });

  final String companyName;
  final String? logoUrl;
  final String primaryColor;
  final String secondaryColor;
  final String? address;
  final List<({String label, String number})> phones;
  final String? footerMessage;
  final String? email;

  factory AppSettings.fromJson(Map<String, dynamic> json) {
    final phones = <({String label, String number})>[];
    final raw = json['phones'];
    if (raw is List) {
      for (final p in raw.whereType<Map>()) {
        phones.add((label: asString(p['label']), number: asString(p['number'])));
      }
    }
    return AppSettings(
      companyName: asString(json['companyName'], 'Store'),
      logoUrl: asStringOrNull(json['logoUrl']),
      primaryColor: asString(json['primaryColor']),
      secondaryColor: asString(json['secondaryColor']),
      address: asStringOrNull(json['address']),
      phones: phones,
      footerMessage: asStringOrNull(json['footerMessage']),
      email: asStringOrNull(json['receiptEmail']),
    );
  }
}
