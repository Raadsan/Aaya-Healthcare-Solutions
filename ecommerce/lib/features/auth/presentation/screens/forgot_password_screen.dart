import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'package:ecommerce/core/di/app_graph.dart';
import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/core/utils/validators.dart';
import 'package:ecommerce/features/auth/presentation/screens/auth_layout.dart';

/// Three steps: email → 6-digit code from the email → new password.
class ForgotPasswordScreen extends StatefulWidget {
  const ForgotPasswordScreen({super.key, this.initialEmail = ''});
  final String initialEmail;

  @override
  State<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

enum _Step { email, code, password }

class _ForgotPasswordScreenState extends State<ForgotPasswordScreen> {
  final _form = GlobalKey<FormState>();
  late final _email = TextEditingController(text: widget.initialEmail);
  final _code = TextEditingController();
  final _password = TextEditingController();
  final _confirm = TextEditingController();
  _Step _step = _Step.email;
  bool _loading = false;
  bool _hide = true;

  @override
  void dispose() {
    for (final c in [_email, _code, _password, _confirm]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _run(Future<void> Function() action) async {
    if (!_form.currentState!.validate()) return;
    setState(() => _loading = true);
    try {
      await action();
    } catch (e) {
      if (mounted) UI.toast(context, e.toString(), error: true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _sendCode() => _run(() async {
        final message = await context.graph.auth.forgotPassword(_email.text.trim());
        if (!mounted) return;
        UI.toast(context, message);
        setState(() => _step = _Step.code);
      });

  Future<void> _resend() async {
    setState(() => _loading = true);
    try {
      await context.graph.auth.forgotPassword(_email.text.trim());
      if (mounted) UI.toast(context, 'A new code has been sent');
    } catch (e) {
      if (mounted) UI.toast(context, e.toString(), error: true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _verify() => _run(() async {
        await context.graph.auth.verifyResetCode(_email.text.trim(), _code.text.trim());
        if (mounted) setState(() => _step = _Step.password);
      });

  Future<void> _reset() => _run(() async {
        await context.graph.auth.resetPassword(_email.text.trim(), _code.text.trim(), _password.text);
        if (!mounted) return;
        UI.toast(context, 'Password changed. Sign in with your new password.');
        Navigator.pop(context);
      });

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

    final (title, subtitle) = switch (_step) {
      _Step.email => ('Forgot password', 'Enter your account email and we will send you a 6-digit code.'),
      _Step.code => ('Check your email', 'Enter the 6-digit code we sent to ${_email.text.trim()}.'),
      _Step.password => ('New password', 'Choose a new password for your account.'),
    };

    return AuthLayout(
      showBack: true,
      title: title,
      subtitle: subtitle,
      child: Form(
        key: _form,
        child: AnimatedSwitcher(
          duration: const Duration(milliseconds: 250),
          child: Column(
            key: ValueKey(_step),
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: switch (_step) {
              _Step.email => [
                  TextFormField(
                    controller: _email,
                    keyboardType: TextInputType.emailAddress,
                    style: inputStyle,
                    decoration: authInputDecoration(context, hintText: 'Enter Your email'),
                    validator: Validators.email,
                    onFieldSubmitted: (_) => _sendCode(),
                  ),
                  const SizedBox(height: 30),
                  AuthPrimaryButton(
                    label: 'Send code',
                    loading: _loading,
                    loadingLabel: 'Sending...',
                    onPressed: _sendCode,
                  ),
                ],
              _Step.code => [
                  TextFormField(
                    controller: _code,
                    keyboardType: TextInputType.number,
                    textAlign: TextAlign.center,
                    maxLength: 6,
                    style: TextStyle(
                      fontFamily: AppFonts.family,
                      fontSize: 26,
                      fontWeight: FontWeight.w600,
                      letterSpacing: 12,
                      color: textPrimary,
                    ),
                    inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                    decoration: authInputDecoration(context, hintText: '------', counterText: ''),
                    validator: (v) => (v == null || v.length != 6) ? 'Enter the 6-digit code' : null,
                    onFieldSubmitted: (_) => _verify(),
                  ),
                  const SizedBox(height: 30),
                  AuthPrimaryButton(
                    label: 'Verify code',
                    loading: _loading,
                    loadingLabel: 'Verifying...',
                    onPressed: _verify,
                  ),
                  const SizedBox(height: 16),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        "Didn't get it?",
                        style: TextStyle(
                          fontFamily: AppFonts.family,
                          fontSize: 14,
                          fontWeight: FontWeight.w400,
                          color: muted,
                        ),
                      ),
                      TextButton(
                        onPressed: _loading ? null : _resend,
                        child: const Text(
                          'Resend code',
                          style: TextStyle(
                            fontFamily: AppFonts.family,
                            fontSize: 14,
                            fontWeight: FontWeight.w600,
                            color: AppColors.secondary,
                          ),
                        ),
                      ),
                    ],
                  ),
                  TextButton(
                    onPressed: () => setState(() => _step = _Step.email),
                    child: Text(
                      'Change email',
                      style: TextStyle(
                        fontFamily: AppFonts.family,
                        fontSize: 14,
                        fontWeight: FontWeight.w500,
                        color: textPrimary,
                      ),
                    ),
                  ),
                ],
              _Step.password => [
                  TextFormField(
                    controller: _password,
                    obscureText: _hide,
                    style: inputStyle,
                    decoration: authInputDecoration(
                      context,
                      hintText: 'Enter new password',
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
                  const SizedBox(height: 18),
                  TextFormField(
                    controller: _confirm,
                    obscureText: _hide,
                    style: inputStyle,
                    decoration: authInputDecoration(context, hintText: 'Confirm new password'),
                    validator: (v) => v != _password.text ? 'Passwords do not match' : null,
                    onFieldSubmitted: (_) => _reset(),
                  ),
                  const SizedBox(height: 30),
                  AuthPrimaryButton(
                    label: 'Reset password',
                    loading: _loading,
                    loadingLabel: 'Saving...',
                    onPressed: _reset,
                  ),
                ],
            },
          ),
        ),
      ),
    );
  }
}
