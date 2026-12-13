import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/core/utils/validators.dart';
import 'package:ecommerce/features/auth/presentation/view_models/auth_provider.dart';
import 'package:ecommerce/features/navigation/presentation/screens/splash_screen.dart';
import 'package:ecommerce/features/auth/presentation/screens/auth_layout.dart';
import 'package:ecommerce/features/auth/presentation/screens/forgot_password_screen.dart';
import 'package:ecommerce/features/auth/presentation/screens/register_screen.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _form = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _hidePassword = true;
  bool _loading = false;

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_form.currentState!.validate()) return;
    setState(() => _loading = true);
    try {
      final user = await context.read<AuthProvider>().login(_email.text, _password.text);
      if (mounted) openHomeFor(context, user);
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

    return AuthLayout(
      title: 'Sign in',
      subtitle: 'Sign in with your email and password to continue shopping.',
      child: Form(
        key: _form,
        child: AutofillGroup(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              TextFormField(
                controller: _email,
                keyboardType: TextInputType.emailAddress,
                textInputAction: TextInputAction.next,
                autofillHints: const [AutofillHints.email],
                style: TextStyle(
                  fontFamily: AppFonts.family,
                  fontSize: 15,
                  fontWeight: FontWeight.w400,
                  color: textPrimary,
                ),
                decoration: authInputDecoration(context, hintText: 'Enter Your email'),
                validator: Validators.email,
              ),
              const SizedBox(height: 18),
              TextFormField(
                controller: _password,
                obscureText: _hidePassword,
                textInputAction: TextInputAction.done,
                autofillHints: const [AutofillHints.password],
                onFieldSubmitted: (_) => _submit(),
                style: TextStyle(
                  fontFamily: AppFonts.family,
                  fontSize: 15,
                  fontWeight: FontWeight.w400,
                  color: textPrimary,
                ),
                decoration: authInputDecoration(
                  context,
                  hintText: 'Enter Your password',
                  suffixIcon: IconButton(
                    icon: Icon(
                      _hidePassword ? Icons.visibility_off_outlined : Icons.visibility_outlined,
                      color: muted,
                      size: 20,
                    ),
                    onPressed: () => setState(() => _hidePassword = !_hidePassword),
                  ),
                ),
                validator: (v) => Validators.required(v, 'Password'),
              ),
              const SizedBox(height: 6),
              Align(
                alignment: Alignment.centerRight,
                child: TextButton(
                  style: TextButton.styleFrom(
                    foregroundColor: textPrimary,
                    padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 6),
                  ),
                  onPressed: () => UI.push(context, ForgotPasswordScreen(initialEmail: _email.text.trim())),
                  child: Text(
                    'Forgot password',
                    style: TextStyle(
                      fontFamily: AppFonts.family,
                      fontSize: 13,
                      fontWeight: FontWeight.w400,
                      color: textPrimary,
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 30),
              AuthPrimaryButton(
                label: 'Login',
                loading: _loading,
                loadingLabel: 'Signing in...',
                onPressed: _submit,
              ),
              const SizedBox(height: 28),
              const AuthSocialButtons(label: 'Or sign in'),
              const SizedBox(height: 24),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text(
                    "Don't have an account?",
                    style: TextStyle(
                      fontFamily: AppFonts.family,
                      fontSize: 14,
                      fontWeight: FontWeight.w300,
                      color: muted,
                    ),
                  ),
                  TextButton(
                    onPressed: () => UI.push(context, const RegisterScreen()),
                    child: const Text(
                      'Sign up',
                      style: TextStyle(
                        fontFamily: AppFonts.family,
                        fontSize: 14,
                        fontWeight: FontWeight.w400,
                        color: AppColors.primary,
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
