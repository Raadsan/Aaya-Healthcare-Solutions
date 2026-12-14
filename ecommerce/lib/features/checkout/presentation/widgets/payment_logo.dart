import 'package:flutter/material.dart';

import 'package:ecommerce/core/constants/asset_paths.dart';
import 'package:ecommerce/features/checkout/data/models/payment_provider.dart';

/// Telecom mark for the number the customer will send money from.
class PaymentBrandLogo extends StatelessWidget {
  const PaymentBrandLogo({super.key, this.provider, this.size = 36});

  final PaymentProvider? provider;
  final double size;

  static String? assetOf(PaymentProvider? provider) {
    final code = (provider?.code ?? provider?.icon ?? '').toUpperCase();
    return switch (code) {
      'EVC' || 'WAAFI' || 'HORMUUD' => AssetPaths.hormuud,
      'SOMTEL' => AssetPaths.somtel,
      'SOMNET' => AssetPaths.somnet,
      _ => null,
    };
  }

  @override
  Widget build(BuildContext context) {
    final asset = assetOf(provider);
    final width = size * 1.7;
    return ClipRRect(
      borderRadius: BorderRadius.circular(size * 0.18),
      child: ColoredBox(
        color: Colors.white,
        child: SizedBox(
          width: width,
          height: size,
          child: asset == null
              ? Icon(Icons.phone_iphone_rounded, size: size * 0.52, color: const Color(0xFF8A847C))
              : Padding(
                  padding: EdgeInsets.all(size * 0.08),
                  child: Image.asset(asset, fit: BoxFit.contain),
                ),
        ),
      ),
    );
  }
}
