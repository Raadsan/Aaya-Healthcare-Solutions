import 'package:ecommerce/core/utils/json_utils.dart';

class PaymentProvider {
  PaymentProvider({
    required this.code,
    required this.name,
    required this.shortName,
    this.phonePrefixes = const [],
    this.icon = '',
  });

  final String code;
  final String name;
  final String shortName;
  final List<String> phonePrefixes;
  final String icon;

  factory PaymentProvider.fromJson(Map<String, dynamic> json) => PaymentProvider(
        code: asString(json['code']),
        name: asString(json['name']),
        shortName: asString(json['shortName'] ?? json['name']),
        phonePrefixes: [
          for (final item in (json['phonePrefixes'] as List? ?? const [])) item.toString(),
        ],
        icon: asString(json['icon']),
      );
}

/// Same prefixes as backend `PAYMENT_PROVIDERS` — used when the API list is empty.
final defaultPaymentProviders = [
  PaymentProvider(
    code: 'EVC',
    name: 'Hormuud',
    shortName: 'Hormuud',
    phonePrefixes: const ['25261', '25277'],
    icon: 'hormuud',
  ),
  PaymentProvider(
    code: 'SOMTEL',
    name: 'Somtel',
    shortName: 'Somtel',
    phonePrefixes: const ['25262', '25263'],
    icon: 'somtel',
  ),
  PaymentProvider(
    code: 'SOMNET',
    name: 'Somnet',
    shortName: 'Somnet',
    phonePrefixes: const ['25268'],
    icon: 'somnet',
  ),
];

PaymentProvider? providerForPhone(List<PaymentProvider> providers, String raw) {
  final digits = raw.replaceAll(RegExp(r'[^0-9]'), '');
  final normalized = digits.startsWith('252') ? digits : '252${digits.replaceFirst(RegExp(r'^0+'), '')}';
  final source = [
    ...providers,
    for (final item in defaultPaymentProviders)
      if (providers.every((p) => p.code.toUpperCase() != item.code.toUpperCase())) item,
  ];
  PaymentProvider? evc;
  PaymentProvider? somtel;
  PaymentProvider? somnet;
  PaymentProvider? other;
  for (final item in source) {
    if (!item.phonePrefixes.any(normalized.startsWith)) continue;
    final code = item.code.toUpperCase();
    if (code == 'EVC') evc ??= item;
    if (code == 'SOMTEL') somtel ??= item;
    if (code == 'SOMNET') somnet ??= item;
    other ??= item;
  }
  return evc ?? somtel ?? somnet ?? other;
}
