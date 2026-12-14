import 'package:flutter/material.dart';

import 'package:provider/provider.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/features/auth/data/models/user.dart';
import 'package:ecommerce/features/auth/presentation/view_models/auth_provider.dart';
import 'package:ecommerce/features/navigation/presentation/screens/auth_routes.dart';
import 'package:ecommerce/shared/widgets/shimmers.dart';

/// Shared frame for login, register and forgot password.
class AuthLayout extends StatelessWidget {
  const AuthLayout({
    super.key,
    required this.title,
    required this.subtitle,
    required this.child,
    this.showBack = false,
    this.topSpacing,
    this.headerSpacing = 44,
  });

  final String title;
  final String subtitle;
  final Widget child;
  final bool showBack;
  final double? topSpacing;
  final double headerSpacing;

  @override
  Widget build(BuildContext context) {
    final textPrimary = Theme.of(context).colorScheme.onSurface;
    final muted = Theme.of(context).colorScheme.onSurfaceVariant.withValues(alpha: 0.65);

    return Scaffold(
      appBar: showBack
          ? AppBar(
              leading: IconButton(
                tooltip: 'Back',
                icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 18, color: AppColors.primary),
                onPressed: () => Navigator.of(context).maybePop(),
              ),
            )
          : null,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 26, vertical: 20),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: Responsive.maxFormWidth),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  SizedBox(height: topSpacing ?? (showBack ? 16 : 56)),
                  Text(
                    title,
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontFamily: AppFonts.family,
                      fontSize: 22,
                      fontWeight: FontWeight.w500,
                      color: textPrimary,
                    ),
                  ),
                  const SizedBox(height: 18),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 10),
                    child: Text(
                      subtitle,
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontFamily: AppFonts.family,
                        fontSize: 14,
                        fontWeight: FontWeight.w300,
                        color: muted,
                        height: 1.55,
                      ),
                    ),
                  ),
                  SizedBox(height: headerSpacing),
                  child,
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Clean rounded input decoration shared across auth screens.
InputDecoration authInputDecoration(
  BuildContext context, {
  required String hintText,
  String? helperText,
  Widget? suffixIcon,
  String? counterText,
}) {
  final isDark = Theme.of(context).brightness == Brightness.dark;
  final borderColor = isDark ? AppColors.borderDark : const Color(0xFFD9D5CE);
  final hintColor = isDark ? AppColors.textHintDark : const Color(0xFFB5B2AC);
  final radius = BorderRadius.circular(10);

  return InputDecoration(
    hintText: hintText,
    helperText: helperText,
    counterText: counterText,
    filled: true,
    fillColor: Colors.transparent,
    hintStyle: TextStyle(
      fontFamily: AppFonts.family,
      fontSize: 14,
      fontWeight: FontWeight.w300,
      color: hintColor,
    ),
    helperStyle: TextStyle(
      fontFamily: AppFonts.family,
      fontSize: 12,
      fontWeight: FontWeight.w300,
      color: Theme.of(context).colorScheme.onSurfaceVariant,
    ),
    errorStyle: const TextStyle(
      fontFamily: AppFonts.family,
      fontSize: 12,
      fontWeight: FontWeight.w400,
      color: AppColors.error,
    ),
    contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 18),
    suffixIcon: suffixIcon,
    border: OutlineInputBorder(borderRadius: radius, borderSide: BorderSide(color: borderColor, width: 1)),
    enabledBorder: OutlineInputBorder(borderRadius: radius, borderSide: BorderSide(color: borderColor, width: 1)),
    focusedBorder: OutlineInputBorder(
      borderRadius: radius,
      borderSide: const BorderSide(color: AppColors.secondary, width: 1.4),
    ),
    errorBorder: OutlineInputBorder(
      borderRadius: radius,
      borderSide: const BorderSide(color: AppColors.error, width: 1),
    ),
    focusedErrorBorder: OutlineInputBorder(
      borderRadius: radius,
      borderSide: const BorderSide(color: AppColors.error, width: 1.4),
    ),
  );
}

/// Primary yellow action button used on Login, Register and Forgot Password.
class AuthPrimaryButton extends StatelessWidget {
  const AuthPrimaryButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.loading = false,
    this.loadingLabel = 'Please wait...',
  });

  final String label;
  final VoidCallback? onPressed;
  final bool loading;
  final String loadingLabel;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 56,
      child: ElevatedButton(
        onPressed: loading ? () {} : onPressed,
        style: ElevatedButton.styleFrom(
          backgroundColor: AppColors.secondary,
          foregroundColor: AppColors.white,
          elevation: 0,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
        ),
        child: loading
            ? ShimmerText(loadingLabel, color: AppColors.white)
            : Text(
                label,
                style: const TextStyle(
                  fontFamily: AppFonts.family,
                  fontSize: 18,
                  fontWeight: FontWeight.w400,
                  color: AppColors.white,
                ),
              ),
      ),
    );
  }
}

/// "Or sign in" + Google & Apple buttons. Apple stays visible on every platform.
class AuthSocialButtons extends StatefulWidget {
  const AuthSocialButtons({super.key, this.label = 'Or sign in'});

  final String label;

  @override
  State<AuthSocialButtons> createState() => _AuthSocialButtonsState();
}

class _AuthSocialButtonsState extends State<AuthSocialButtons> {
  bool _busy = false;

  Future<void> _run(Future<AppUser?> Function() signIn) async {
    if (_busy) return;
    setState(() => _busy = true);
    try {
      final user = await signIn();
      if (!mounted || user == null) return;
      openHomeFor(context, user);
    } catch (e) {
      if (mounted) UI.toast(context, e.toString(), error: true);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final textPrimary = Theme.of(context).colorScheme.onSurface;
    final auth = context.read<AuthProvider>();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          widget.label,
          textAlign: TextAlign.center,
          style: TextStyle(
            fontFamily: AppFonts.family,
            fontSize: 13,
            fontWeight: FontWeight.w400,
            color: textPrimary,
          ),
        ),
        const SizedBox(height: 20),
        Row(
          children: [
            Expanded(
              child: _SocialButton(
                label: 'Google',
                icon: const _GoogleLogo(size: 22),
                onPressed: _busy ? null : () => _run(auth.signInWithGoogle),
              ),
            ),
            const SizedBox(width: 18),
            Expanded(
              child: _SocialButton(
                label: 'Apple',
                icon: const Icon(Icons.apple, size: 26, color: AppColors.white),
                background: AppColors.black,
                foreground: AppColors.white,
                onPressed: _busy ? null : () => _run(auth.signInWithApple),
              ),
            ),
          ],
        ),
      ],
    );
  }
}

class _SocialButton extends StatelessWidget {
  const _SocialButton({
    required this.label,
    required this.icon,
    required this.onPressed,
    this.background,
    this.foreground,
  });

  final String label;
  final Widget icon;
  final VoidCallback? onPressed;
  final Color? background;
  final Color? foreground;

  @override
  Widget build(BuildContext context) {
    final bg = background ?? AppColors.secondaryForth;
    final fg = foreground ?? AppColors.black;
    return SizedBox(
      height: 54,
      child: ElevatedButton(
        onPressed: onPressed,
        style: ElevatedButton.styleFrom(
          backgroundColor: bg,
          foregroundColor: fg,
          disabledBackgroundColor: bg.withValues(alpha: 0.6),
          elevation: 0,
          padding: const EdgeInsets.symmetric(horizontal: 14),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            icon,
            const SizedBox(width: 10),
            Flexible(
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontFamily: AppFonts.family,
                  fontSize: 16,
                  fontWeight: FontWeight.w400,
                  color: fg,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _GoogleLogo extends StatelessWidget {
  const _GoogleLogo({this.size = 22});
  final double size;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: size,
      height: size,
      child: CustomPaint(painter: _GoogleLogoPainter()),
    );
  }
}

class _GoogleLogoPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final stroke = size.width * 0.21;
    final center = Offset(size.width / 2, size.height / 2);
    final radius = (size.width - stroke) / 2;
    final rect = Rect.fromCircle(center: center, radius: radius);

    Paint arcPaint(Color color) => Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.butt;

    // Red (top), Yellow (left), Green (bottom), Blue (right + bar).
    canvas.drawArc(rect, 3.72, 1.82, false, arcPaint(const Color(0xFFEA4335)));
    canvas.drawArc(rect, 2.42, 1.38, false, arcPaint(const Color(0xFFFBBC05)));
    canvas.drawArc(rect, 0.76, 1.72, false, arcPaint(const Color(0xFF34A853)));
    canvas.drawArc(rect, -0.05, 0.88, false, arcPaint(const Color(0xFF4285F4)));

    final barPaint = Paint()
      ..color = const Color(0xFF4285F4)
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.butt;
    canvas.drawLine(
      Offset(center.dx, center.dy),
      Offset(center.dx + radius + stroke * 0.45, center.dy),
      barPaint,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
