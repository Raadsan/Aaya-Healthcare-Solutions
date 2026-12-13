import 'package:flutter/material.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:iconly/iconly.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/core/utils/validators.dart';
import 'package:ecommerce/features/auth/presentation/view_models/auth_provider.dart';
import 'package:ecommerce/shared/widgets/common.dart';
import 'package:ecommerce/core/di/app_graph.dart';

/// Edit name, phone and profile photo.
class AccountScreen extends StatefulWidget {
  const AccountScreen({super.key});

  @override
  State<AccountScreen> createState() => _AccountScreenState();
}

class _AccountScreenState extends State<AccountScreen> {
  final _form = GlobalKey<FormState>();
  late final _name = TextEditingController(text: context.read<AuthProvider>().user?.fullName ?? '');
  late final _phone = TextEditingController(text: context.read<AuthProvider>().user?.phone ?? '');
  XFile? _image;
  bool _saving = false;

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    super.dispose();
  }

  Future<void> _pickImage() async {
    try {
      final file = await ImagePicker().pickImage(source: ImageSource.gallery, imageQuality: 80, maxWidth: 800);
      if (file == null) return;
      if (await file.length() > 2 * 1024 * 1024) {
        if (mounted) UI.toast(context, 'Image must be 2MB or smaller', error: true);
        return;
      }
      setState(() => _image = file);
    } catch (e) {
      if (mounted) UI.toast(context, 'Could not open gallery: $e', error: true);
    }
  }

  Future<void> _save() async {
    if (!_form.currentState!.validate()) return;
    setState(() => _saving = true);
    try {
      await context.read<AuthProvider>().updateProfile(
            fullName: _name.text.trim(),
            phone: _phone.text.trim(),
            image: _image,
          );
      if (!mounted) return;
      setState(() => _image = null);
      UI.toast(context, 'Profile updated');
    } catch (e) {
      if (mounted) UI.toast(context, e.toString(), error: true);
    }
    if (mounted) setState(() => _saving = false);
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user!;
    final pad = Responsive.horizontalPadding(context);
    return Scaffold(
      appBar: AppBar(title: const Text('Account')),
      body: MaxWidth(
        maxWidth: 600,
        child: Form(
          key: _form,
          child: ListView(
            padding: EdgeInsets.all(pad),
            children: [
              Center(
                child: Stack(
                  children: [
                    if (_image == null)
                      Avatar(imageUrl: user.profileImage, initials: user.initials, size: 108)
                    else
                      FutureBuilder(
                        future: _image!.readAsBytes(),
                        builder: (_, snap) => CircleAvatar(
                          radius: 54,
                          backgroundColor: AppColors.primaryLight,
                          foregroundImage: snap.hasData ? MemoryImage(snap.data!) : null,
                        ),
                      ),
                    Positioned(
                      right: 0,
                      bottom: 0,
                      child: Material(
                        color: AppColors.primary,
                        shape: const CircleBorder(),
                        child: InkWell(
                          customBorder: const CircleBorder(),
                          onTap: _pickImage,
                          child: Padding(
                            padding: const EdgeInsets.all(9),
                            child: Icon(IconlyBold.camera, size: 18, color: AppColors.onPrimary),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              Center(child: Text(user.email, style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, color: Theme.of(context).colorScheme.onSurfaceVariant))),
              if (user.customerCode != null)
                Center(child: Text('Customer ID: ${user.customerCode}', style: const TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 12))),
              const SizedBox(height: 28),
              TextFormField(
                controller: _name,
                textCapitalization: TextCapitalization.words,
                decoration: const InputDecoration(labelText: 'Full name', prefixIcon: Icon(IconlyLight.profile)),
                validator: Validators.fullName,
              ),
              const SizedBox(height: 14),
              TextFormField(
                initialValue: user.email,
                enabled: false,
                decoration: const InputDecoration(labelText: 'Email', prefixIcon: Icon(IconlyLight.message)),
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: _phone,
                keyboardType: TextInputType.phone,
                decoration: const InputDecoration(labelText: 'Phone', prefixIcon: Icon(IconlyLight.call)),
                validator: Validators.optionalPhone,
              ),
              const SizedBox(height: 24),
              AppButton(label: 'Save changes', loading: _saving, loadingLabel: 'Saving...', onPressed: _save),
              const SizedBox(height: 12),
              AppButton(
                label: 'Change password',
                icon: IconlyLight.lock,
                outlined: true,
                onPressed: () => UI.push(context, const ChangePasswordScreen()),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class ChangePasswordScreen extends StatefulWidget {
  const ChangePasswordScreen({super.key});

  @override
  State<ChangePasswordScreen> createState() => _ChangePasswordScreenState();
}

class _ChangePasswordScreenState extends State<ChangePasswordScreen> {
  final _form = GlobalKey<FormState>();
  final _current = TextEditingController();
  final _next = TextEditingController();
  final _confirm = TextEditingController();
  bool _hide = true;
  bool _saving = false;

  @override
  void dispose() {
    _current.dispose();
    _next.dispose();
    _confirm.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (!_form.currentState!.validate()) return;
    setState(() => _saving = true);
    try {
      await context.graph.auth.changePassword(_current.text, _next.text);
      if (!mounted) return;
      UI.toast(context, 'Password changed');
      Navigator.pop(context);
    } catch (e) {
      if (mounted) UI.toast(context, e.toString(), error: true);
    }
    if (mounted) setState(() => _saving = false);
  }

  @override
  Widget build(BuildContext context) {
    final pad = Responsive.horizontalPadding(context);
    final toggle = IconButton(
      icon: Icon(_hide ? IconlyLight.show : IconlyLight.hide),
      onPressed: () => setState(() => _hide = !_hide),
    );
    return Scaffold(
      appBar: AppBar(title: const Text('Change password')),
      body: MaxWidth(
        maxWidth: 600,
        child: Form(
          key: _form,
          child: ListView(
            padding: EdgeInsets.all(pad),
            children: [
              TextFormField(
                controller: _current,
                obscureText: _hide,
                decoration: InputDecoration(labelText: 'Current password', prefixIcon: const Icon(IconlyLight.lock), suffixIcon: toggle),
                validator: (v) => Validators.required(v, 'Current password'),
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: _next,
                obscureText: _hide,
                decoration: const InputDecoration(
                  labelText: 'New password',
                  helperText: 'At least 8 characters with a letter and a number',
                  prefixIcon: Icon(IconlyLight.lock),
                ),
                validator: Validators.password,
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: _confirm,
                obscureText: _hide,
                decoration: const InputDecoration(labelText: 'Confirm new password', prefixIcon: Icon(IconlyLight.lock)),
                validator: (v) => v != _next.text ? 'Passwords do not match' : null,
              ),
              const SizedBox(height: 24),
              AppButton(label: 'Update password', loading: _saving, loadingLabel: 'Saving...', onPressed: _save),
            ],
          ),
        ),
      ),
    );
  }
}
