import 'package:flutter/material.dart';
import '../../../../shared/widgets/custom_button.dart';
import '../widgets/auth_header.dart';

class LoginScreen extends StatelessWidget {
  const LoginScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Login')),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const AuthHeader(
                title: 'Welcome Back',
                subtitle: 'Sign in to access your ecommerce account',
              ),
              const Spacer(),
              CustomButton(
                text: 'Sign In',
                onPressed: () {},
              ),
            ],
          ),
        ),
      ),
    );
  }
}
