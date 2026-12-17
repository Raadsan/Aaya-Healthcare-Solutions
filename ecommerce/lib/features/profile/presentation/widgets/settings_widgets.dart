import 'package:flutter/material.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:iconly/iconly.dart';
import 'package:provider/provider.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/features/profile/presentation/view_models/app_provider.dart';
import 'package:ecommerce/features/auth/presentation/view_models/auth_provider.dart';
import 'package:ecommerce/shared/widgets/common.dart';
import 'package:ecommerce/features/auth/presentation/screens/login_screen.dart';
import 'package:ecommerce/features/profile/presentation/screens/account_screens.dart';
import 'package:ecommerce/features/cart/presentation/view_models/cart_provider.dart';
import 'package:ecommerce/features/wishlist/presentation/view_models/wishlist_provider.dart';
import 'package:ecommerce/features/notifications/presentation/view_models/notification_provider.dart';

/// Profile header at the top of Settings.
class ProfileHeader extends StatelessWidget {
  const ProfileHeader({super.key, this.subtitle});
  final String? subtitle;

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user;
    if (user == null) return const SizedBox.shrink();
    return SurfaceCard(
      onTap: () => UI.push(context, const AccountScreen()),
      child: Row(
        children: [
          Avatar(imageUrl: user.profileImage, initials: user.initials, size: 60),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(user.fullName, style: const TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontWeight: FontWeight.w700, fontSize: 17)),
                Text(user.email, style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, color: Theme.of(context).colorScheme.onSurfaceVariant)),
                if (subtitle != null) ...[const SizedBox(height: 4), StatusChip('process', label: subtitle)],
              ],
            ),
          ),
          const Icon(IconlyLight.arrow_right_2),
        ],
      ),
    );
  }
}

class SettingsGroup extends StatelessWidget {
  const SettingsGroup({super.key, required this.children, this.title});
  final List<Widget> children;
  final String? title;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (title != null)
          Padding(
            padding: const EdgeInsets.fromLTRB(4, 20, 4, 8),
            child: Text(title!.toUpperCase(),
                style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, 
                  fontSize: 12,
                  letterSpacing: 0.8,
                  fontWeight: FontWeight.w600,
                  color: Theme.of(context).colorScheme.onSurfaceVariant,
                )),
          ),
        SurfaceCard(
          padding: EdgeInsets.zero,
          child: Column(
            children: [
              for (var i = 0; i < children.length; i++) ...[
                children[i],
                if (i < children.length - 1) const Divider(height: 1, indent: 64),
              ],
            ],
          ),
        ),
      ],
    );
  }
}

class SettingsTile extends StatelessWidget {
  const SettingsTile({
    super.key,
    required this.icon,
    required this.title,
    this.subtitle,
    this.onTap,
    this.trailing,
    this.color,
    this.badge = 0,
  });

  final IconData icon;
  final String title;
  final String? subtitle;
  final VoidCallback? onTap;
  final Widget? trailing;
  final Color? color;
  final int badge;

  @override
  Widget build(BuildContext context) {
    final tint = color ?? AppColors.primary;
    return ListTile(
      onTap: onTap,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 2),
      leading: Container(
        padding: const EdgeInsets.all(9),
        decoration: BoxDecoration(color: tint.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(12)),
        child: CountBadge(count: badge, child: Icon(icon, color: tint, size: 20)),
      ),
      title: Text(title, style: TextStyle(fontFamily: AppFonts.family, fontSize: 14, fontWeight: AppFonts.title, color: color)),
      subtitle: subtitle == null ? null : Text(subtitle!, style: const TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 12)),
      trailing: trailing ?? (onTap == null ? null : const Icon(IconlyLight.arrow_right_2, size: 18)),
    );
  }
}

/// Light / Dark / System picker tile.
class ThemeModeTile extends StatelessWidget {
  const ThemeModeTile({super.key});

  static const _labels = {ThemeMode.system: 'System', ThemeMode.light: 'Light', ThemeMode.dark: 'Dark'};

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppProvider>();
    return SettingsTile(
      icon: app.themeMode == ThemeMode.dark ? IconlyLight.star : IconlyLight.discovery,
      title: 'Theme mode',
      subtitle: _labels[app.themeMode],
      onTap: () => showModalBottomSheet(
        context: context,
        constraints: const BoxConstraints(maxWidth: 560),
        builder: (ctx) => SafeArea(
          child: RadioGroup<ThemeMode>(
            groupValue: app.themeMode,
            onChanged: (mode) {
              if (mode != null) app.setThemeMode(mode);
              Navigator.pop(ctx);
            },
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Padding(
                  padding: EdgeInsets.all(16),
                  child: Text('Theme mode', style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontWeight: FontWeight.w700, fontSize: 18)),
                ),
                for (final entry in _labels.entries)
                  RadioListTile<ThemeMode>(
                    value: entry.key,
                    title: Text(entry.value),
                    secondary: Icon(switch (entry.key) {
                      ThemeMode.light => Icons.light_mode_outlined,
                      ThemeMode.dark => Icons.dark_mode_outlined,
                      ThemeMode.system => Icons.brightness_auto_outlined,
                    }),
                  ),
                const SizedBox(height: 12),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class DeleteAccountTile extends StatelessWidget {
  const DeleteAccountTile({super.key});

  @override
  Widget build(BuildContext context) {
    return SettingsTile(
      icon: IconlyLight.delete,
      title: 'Delete account',
      subtitle: 'Permanently close this account',
      color: AppColors.error,
      onTap: () async {
        final ok = await UI.confirm(
          context,
          title: 'Delete account',
          message: 'This cannot be undone. Your account will be closed.',
          confirmText: 'Delete',
          destructive: true,
        );
        if (!ok || !context.mounted) return;
        try {
          await context.read<AuthProvider>().deleteAccount();
          if (!context.mounted) return;
          context.read<CartProvider>().reset();
          context.read<WishlistProvider>().clear();
          context.read<NotificationProvider>().setUnread(0);
          Navigator.of(context).pushAndRemoveUntil(MaterialPageRoute(builder: (_) => const LoginScreen()), (_) => false);
        } catch (e) {
          if (context.mounted) UI.toast(context, e.toString(), error: true);
        }
      },
    );
  }
}

class LogoutTile extends StatelessWidget {
  const LogoutTile({super.key});

  @override
  Widget build(BuildContext context) {
    return SettingsTile(
      icon: IconlyLight.logout,
      title: 'Logout',
      color: AppColors.error,
      trailing: const SizedBox.shrink(),
      onTap: () async {
        final ok = await UI.confirm(
          context,
          title: 'Logout',
          message: 'Do you want to sign out?',
          confirmText: 'Logout',
          destructive: true,
        );
        if (!ok || !context.mounted) return;
        context.read<CartProvider>().reset();
        context.read<WishlistProvider>().clear();
        context.read<NotificationProvider>().setUnread(0);
        await context.read<AuthProvider>().logout();
        if (!context.mounted) return;
        Navigator.of(context, rootNavigator: true).popUntil((route) => route.isFirst);
      },
    );
  }
}
