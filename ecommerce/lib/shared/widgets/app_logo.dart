import 'package:flutter/material.dart';

import 'package:ecommerce/core/constants/asset_paths.dart';
import 'package:ecommerce/core/theme/app_colors.dart';

/// Brand mark from `images/aayaLogo.png`, used on the splash screen,
/// login, register, and anywhere else the app shows its logo.
class AppLogo extends StatelessWidget {
  const AppLogo({super.key, this.size = 84, this.background});

  final double size;
  final Color? background;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      padding: EdgeInsets.all(size * 0.14),
      decoration: BoxDecoration(color: background ?? AppColors.white, shape: BoxShape.circle),
      child: Image.asset(AssetPaths.logo, fit: BoxFit.contain),
    );
  }
}
