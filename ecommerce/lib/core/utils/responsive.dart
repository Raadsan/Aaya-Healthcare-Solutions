import 'package:flutter/material.dart';

/// Breakpoints used across the app so every screen adapts the same way
/// on phones, tablets, desktop and web.
class Responsive {
  Responsive._();

  static const double tablet = 600;
  static const double desktop = 1024;

  /// Content never stretches wider than this on big screens.
  static const double maxContentWidth = 1200;

  /// Forms (login, address, ...) stay readable at this width.
  static const double maxFormWidth = 480;

  static double width(BuildContext context) => MediaQuery.sizeOf(context).width;

  static bool isPhone(BuildContext context) => width(context) < tablet;
  static bool isTablet(BuildContext context) => width(context) >= tablet && width(context) < desktop;
  static bool isDesktop(BuildContext context) => width(context) >= desktop;

  /// Side rail instead of bottom bar from this width on.
  static bool useRail(BuildContext context) => width(context) >= 840;

  /// Number of product columns for an available width.
  static int gridColumns(double width) {
    if (width >= 1100) return 5;
    if (width >= 860) return 4;
    if (width >= 600) return 3;
    return 2;
  }

  static double horizontalPadding(BuildContext context) {
    final w = width(context);
    if (w >= desktop) return 32;
    if (w >= tablet) return 24;
    return 16;
  }
}

/// Centres its child and caps its width.
class MaxWidth extends StatelessWidget {
  const MaxWidth({super.key, required this.child, this.maxWidth = Responsive.maxContentWidth});

  final Widget child;
  final double maxWidth;

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: Alignment.topCenter,
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: maxWidth),
        child: child,
      ),
    );
  }
}
