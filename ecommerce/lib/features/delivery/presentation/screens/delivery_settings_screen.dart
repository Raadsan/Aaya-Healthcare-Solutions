import 'package:flutter/material.dart';
import 'package:iconly/iconly.dart';

import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/features/profile/presentation/screens/account_screens.dart';
import 'package:ecommerce/features/profile/presentation/screens/help_center_screen.dart';
import 'package:ecommerce/features/profile/presentation/widgets/settings_widgets.dart';
import 'package:ecommerce/features/navigation/presentation/screens/delivery_shell.dart';

class DeliverySettingsScreen extends StatelessWidget {
  const DeliverySettingsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final pad = Responsive.horizontalPadding(context);
    return Scaffold(
      appBar: AppBar(title: const Text('Settings'), automaticallyImplyLeading: false),
      body: MaxWidth(
        maxWidth: 760,
        child: ListView(
          padding: EdgeInsets.fromLTRB(pad, 8, pad, 32),
          children: [
            const ProfileHeader(subtitle: 'Delivery'),
            SettingsGroup(
              title: 'General',
              children: [
                SettingsTile(
                  icon: IconlyLight.profile,
                  title: 'Account',
                  subtitle: 'Name, phone, photo and password',
                  onTap: () => UI.push(context, const AccountScreen()),
                ),
                const ThemeModeTile(),
                SettingsTile(
                  icon: IconlyLight.send,
                  title: 'My deliveries',
                  onTap: () => DeliveryShell.of(context)?.select(1),
                ),
                SettingsTile(
                  icon: IconlyLight.notification,
                  title: 'Notifications',
                  onTap: () => DeliveryShell.of(context)?.select(2),
                ),
                SettingsTile(
                  icon: IconlyLight.info_square,
                  title: 'Help center',
                  onTap: () => UI.push(context, const HelpCenterScreen(forDelivery: true)),
                ),
              ],
            ),
            const SettingsGroup(children: [LogoutTile()]),
          ],
        ),
      ),
    );
  }
}
