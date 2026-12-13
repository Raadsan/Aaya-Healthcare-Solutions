import 'package:flutter/material.dart';

/// Poppins weights used by the app. Change them here to restyle every screen.
class AppFonts {
  AppFonts._();

  static const family = 'Poppins';

  /// Titles, prices, app bars and button names.
  static const title = FontWeight.w500;

  /// Body copy, descriptions and the rest of the interface.
  static const body = FontWeight.w400;

  /// Input placeholders.
  static const hint = FontWeight.w100;

  static const upright = FontStyle.normal;

  /// A complete Poppins style: family, size, weight and style are always set.
  static TextStyle of({
    required double size,
    FontWeight weight = body,
    FontStyle fontStyle = upright,
    Color? color,
    double? height,
    TextDecoration? decoration,
  }) =>
      TextStyle(
        fontFamily: family,
        fontSize: size,
        fontWeight: weight,
        fontStyle: fontStyle,
        color: color,
        height: height,
        decoration: decoration,
      );

  static TextStyle titleOf(TextStyle? style) => _with(style, title);

  static TextStyle regular(TextStyle? style) => _with(style, body);

  static TextStyle thin(TextStyle? style) => _with(style, hint);

  static TextStyle _with(TextStyle? style, FontWeight weight) => (style ?? of(size: 14)).copyWith(
        fontFamily: family,
        fontWeight: weight,
        fontStyle: style?.fontStyle ?? upright,
      );

  static TextTheme textTheme(TextTheme base) {
    TextStyle? asTitle(TextStyle? style) => style == null ? null : titleOf(style);
    TextStyle? asBody(TextStyle? style) => style == null ? null : regular(style);
    return base.copyWith(
      displayLarge: asTitle(base.displayLarge),
      displayMedium: asTitle(base.displayMedium),
      displaySmall: asTitle(base.displaySmall),
      headlineLarge: asTitle(base.headlineLarge),
      headlineMedium: asTitle(base.headlineMedium),
      headlineSmall: asTitle(base.headlineSmall),
      titleLarge: asTitle(base.titleLarge),
      titleMedium: asTitle(base.titleMedium),
      titleSmall: asTitle(base.titleSmall),
      bodyLarge: asBody(base.bodyLarge),
      bodyMedium: asBody(base.bodyMedium),
      bodySmall: asBody(base.bodySmall),
      labelLarge: asBody(base.labelLarge),
      labelMedium: asBody(base.labelMedium),
      labelSmall: asBody(base.labelSmall),
    );
  }
}
