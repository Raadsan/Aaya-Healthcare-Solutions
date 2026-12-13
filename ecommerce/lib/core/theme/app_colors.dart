import 'package:flutter/material.dart';

/// Every colour the app uses lives here, each under its own name.
/// Brand colours and the company name are fixed in the app.
class AppColors {
  AppColors._();

  static const String companyName = 'Aaya Healthcare';

  static const Color primary = Color(0xFF87030B);
  static const Color secondary = Color(0xFFE2A222);
  static const Color secondaryForth = Color(0xFFF4DAA7);
  static const Color placeholder = Color(0xFFD9D9D9);

  /// Text/icon colour that stays readable on top of [primary].
  static Color get onPrimary => foregroundFor(primary);

  /// Text/icon colour that stays readable on top of [secondary].
  static Color get onSecondary => foregroundFor(secondary);

  static Color get primaryLight => primary.withValues(alpha: 0.12);
  static Color get secondaryLight => secondary.withValues(alpha: 0.35);

  // ---- Neutrals (light) ----
  static const Color white = Color(0xFFFFFFFF);
  static const Color black = Color(0xFF000000);
  static const Color backgroundLight = Color(0xFFFEFBF5);
  static const Color surfaceLight = Color(0xFFFFFFFF);
  static const Color borderLight = Color(0xFFE5E7EB);
  static const Color textPrimaryLight = Color(0xFF111827);
  static const Color textSecondaryLight = Color(0xFF6B7280);
  static const Color textHintLight = Color(0xFF9CA3AF);

  // ---- Neutrals (dark) ----
  static const Color backgroundDark = Color(0xFF0F141A);
  static const Color surfaceDark = Color(0xFF1A212B);
  static const Color borderDark = Color(0xFF2B3440);
  static const Color textPrimaryDark = Color(0xFFF3F4F6);
  static const Color textSecondaryDark = Color(0xFFA1A8B3);
  static const Color textHintDark = Color(0xFF6B7280);

  // ---- Feedback ----
  static const Color success = Color(0xFF16A34A);
  static const Color warning = Color(0xFFF59E0B);
  static const Color error = Color(0xFFDC2626);
  static const Color info = Color(0xFF2563EB);

  // ---- Commerce ----
  static const Color star = Color(0xFFFBBF24);
  static const Color discount = Color(0xFFEF4444);
  static const Color favorite = Color(0xFFE11D48);
  static const Color price = Color(0xFF111827);
  static const Color strikePrice = Color(0xFF9CA3AF);

  // ---- Order status (pending, process, confirm, reject, return) ----
  static const Color statusPending = Color(0xFFF59E0B);
  static const Color statusProcess = Color(0xFF3B82F6);
  static const Color statusConfirm = Color(0xFF16A34A);
  static const Color statusReject = Color(0xFFDC2626);
  static const Color statusReturn = Color(0xFF8B5CF6);

  // ---- Delivery status extras ----
  static const Color statusWaiting = Color(0xFF64748B);
  static const Color statusOnTheWay = Color(0xFF0EA5E9);

  // ---- Shimmer ----
  static const Color shimmerBaseLight = Color(0xFFE5E7EB);
  static const Color shimmerHighlightLight = Color(0xFFF9FAFB);
  static const Color shimmerBaseDark = Color(0xFF26303B);
  static const Color shimmerHighlightDark = Color(0xFF34404D);

  /// Parses `#RRGGBB` (as stored by the backend). Returns null if invalid.
  static Color? fromHex(String? hex) {
    if (hex == null) return null;
    final value = hex.replaceAll('#', '').trim();
    if (value.length != 6) return null;
    final parsed = int.tryParse(value, radix: 16);
    return parsed == null ? null : Color(0xFF000000 | parsed);
  }

  static String toHex(Color color) =>
      '#${(color.toARGB32() & 0xFFFFFF).toRadixString(16).padLeft(6, '0')}';

  static Color foregroundFor(Color background) =>
      ThemeData.estimateBrightnessForColor(background) == Brightness.dark ? white : textPrimaryLight;

  /// Colour for any order / request / delivery status coming from the API.
  static Color forStatus(String status) {
    switch (status) {
      case 'pending':
      case 'reviewing':
        return statusPending;
      case 'process':
      case 'assigned':
      case 'picked_up':
        return statusProcess;
      case 'on_the_way':
        return statusOnTheWay;
      case 'confirm':
      case 'accept':
      case 'delivered':
        return statusConfirm;
      case 'reject':
      case 'failed':
        return statusReject;
      case 'return':
        return statusReturn;
      case 'waiting':
        return statusWaiting;
      default:
        return textSecondaryLight;
    }
  }
}
