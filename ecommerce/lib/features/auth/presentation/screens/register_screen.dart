import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/core/utils/validators.dart';
import 'package:ecommerce/features/auth/presentation/view_models/auth_provider.dart';
import 'package:ecommerce/features/navigation/presentation/screens/splash_screen.dart';
import 'package:ecommerce/features/auth/presentation/screens/auth_layout.dart';

class RegisterScreen extends StatefulWidget {
  const RegisterScreen({super.key});

  @override
  State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  final _form = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _phone = TextEditingController();
  final _password = TextEditingController();
  final _confirm = TextEditingController();
  bool _hide = true;
  bool _loading = false;

  @override
  void dispose() {
    for (final c in [_name, _email, _phone, _password, _confirm]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_form.currentState!.validate()) return;
    setState(() => _loading = true);
    try {
      final user = await context.read<AuthProvider>().register(
            fullName: _name.text,
            email: _email.text,
            password: _password.text,
            phone: _phone.text,
          );
      if (mounted) {
        UI.toast(context, 'Account created. Welcome!');
        openHomeFor(context, user);
      }
    } catch (e) {
      if (mounted) UI.toast(context, e.toString(), error: true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final textPrimary = Theme.of(context).colorScheme.onSurface;
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    final inputStyle = TextStyle(
      fontFamily: AppFonts.family,
      fontSize: 15,
      fontWeight: FontWeight.w400,
      color: textPrimary,
    );

    return AuthLayout(
      showBack: true,
      topSpacing: 8,
      headerSpacing: 32,
      title: 'Sign up',
      subtitle: 'Create your account to order products and track deliveries.',
      child: Form(
        key: _form,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            TextFormField(
              controller: _name,
              textCapitalization: TextCapitalization.words,
              textInputAction: TextInputAction.next,
              style: inputStyle,
              decoration: authInputDecoration(context, hintText: 'Enter your full name'),
              validator: Validators.fullName,
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: _email,
              keyboardType: TextInputType.emailAddress,
              textInputAction: TextInputAction.next,
              style: inputStyle,
              decoration: authInputDecoration(context, hintText: 'Enter your email'),
              validator: Validators.email,
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: _phone,
              keyboardType: TextInputType.phone,
              textInputAction: TextInputAction.next,
              style: inputStyle,
              decoration: authInputDecoration(context, hintText: 'Enter your phone (optional)'),
              validator: Validators.optionalPhone,
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: _password,
              obscureText: _hide,
              textInputAction: TextInputAction.next,
              style: inputStyle,
              decoration: authInputDecoration(
                context,
                hintText: 'Enter your password',
                helperText: 'At least 8 characters with a letter and a number',
                suffixIcon: IconButton(
                  icon: Icon(
                    _hide ? Icons.visibility_off_outlined : Icons.visibility_outlined,
                    color: muted,
                    size: 20,
                  ),
                  onPressed: () => setState(() => _hide = !_hide),
                ),
              ),
              validator: Validators.password,
            ),
            const SizedBox(height: 30),
            AuthPrimaryButton(
              label: 'Create account',
              loading: _loading,
              loadingLabel: 'Creating account...',
              onPressed: _submit,
            ),
            const SizedBox(height: 26),
            const AuthSocialButtons(label: 'Or sign up'),
            const SizedBox(height: 22),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(
                  'Already have an account?',
                  style: TextStyle(
                    fontFamily: AppFonts.family,
                    fontSize: 14,
                    fontWeight: FontWeight.w300,
                    color: muted,
                  ),
                ),
                TextButton(
                  onPressed: () => Navigator.pop(context),
                  child: const Text(
                    'Sign in',
                    style: TextStyle(
                      fontFamily: AppFonts.family,
                      fontSize: 14,
                      fontWeight: FontWeight.w400,
                      color: AppColors.secondary,
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
