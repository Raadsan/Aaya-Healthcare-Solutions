import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:ecommerce/features/auth/data/models/user.dart';
import 'package:ecommerce/features/profile/presentation/view_models/app_provider.dart';
import 'package:ecommerce/features/auth/presentation/view_models/auth_provider.dart';
import 'package:ecommerce/shared/widgets/app_logo.dart';
import 'package:ecommerce/shared/widgets/shimmers.dart';
import 'package:ecommerce/features/auth/presentation/screens/login_screen.dart';
import 'package:ecommerce/features/navigation/presentation/screens/customer_shell.dart';
import 'package:ecommerce/features/navigation/presentation/screens/delivery_shell.dart';

/// Loads branding and checks the saved session, then opens the right home.
class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _start();
    });
  }

  Future<void> _start() async {
    final app = context.read<AppProvider>();
    final auth = context.read<AuthProvider>();
    await Future.wait([app.loadSettings(), auth.restoreSession()]);
    if (!mounted) return;
    openHomeFor(context, auth.isLoggedIn ? auth.user : null);
  }

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppProvider>();
    return Scaffold(
      backgroundColor: AppColors.primary,
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const AppLogo(size: 110),
            const SizedBox(height: 24),
            Text(
              app.companyName,
              textAlign: TextAlign.center,
              style: TextStyle(fontFamily: AppFonts.family, fontSize: 24, fontWeight: AppFonts.title, color: AppColors.onPrimary),
            ),
            const SizedBox(height: 28),
            ShimmerText('Loading...', color: AppColors.onPrimary),
          ],
        ),
      ),
    );
  }
}

/// Sends the user to the bottom navigation for their role
/// (customers and delivery staff each have their own), or to login.
void openHomeFor(BuildContext context, AppUser? user) {
  final Widget page;
  if (user == null) {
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
