import 'package:flutter/material.dart';

import 'package:ecommerce/features/auth/data/models/user.dart';
import 'package:ecommerce/features/auth/presentation/screens/login_screen.dart';
import 'package:ecommerce/features/navigation/presentation/screens/customer_shell.dart';
import 'package:ecommerce/features/navigation/presentation/screens/delivery_shell.dart';

/// After login / register, replace the stack with the shell for that role.
void openHomeFor(BuildContext context, AppUser? user) {
  final Widget page;
  if (user == null || !user.isActive) {
    page = const LoginScreen();
  } else if (user.isDelivery) {
    page = const DeliveryShell();
  } else {
    page = const CustomerShell();
  }
  Navigator.of(context).pushAndRemoveUntil(
    PageRouteBuilder(
      pageBuilder: (_, _, _) => page,
      transitionsBuilder: (_, anim, _, child) => FadeTransition(opacity: anim, child: child),
    ),
    (_) => false,
  );
}
