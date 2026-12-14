import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import 'package:ecommerce/features/auth/presentation/screens/login_screen.dart';
import 'package:ecommerce/features/auth/presentation/view_models/auth_provider.dart';
import 'package:ecommerce/features/navigation/presentation/screens/customer_shell.dart';
import 'package:ecommerce/features/navigation/presentation/screens/delivery_shell.dart';
import 'package:ecommerce/features/profile/presentation/view_models/app_provider.dart';

/// First screen: login if there is no session, home if the saved user is still valid.
class AuthGate extends StatefulWidget {
  const AuthGate({super.key});

  @override
  State<AuthGate> createState() => _AuthGateState();
}

class _AuthGateState extends State<AuthGate> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final app = context.read<AppProvider>();
      final auth = context.read<AuthProvider>();
      app.loadSettings();
      auth.restoreSession();
    });
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    if (auth.isLoggedIn) {
      return auth.user!.isDelivery ? const DeliveryShell() : const CustomerShell();
    }
    return const LoginScreen();
  }
}
