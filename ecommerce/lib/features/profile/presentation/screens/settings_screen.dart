import 'package:flutter/material.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:iconly/iconly.dart';
import 'package:provider/provider.dart';

import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/features/profile/presentation/view_models/app_provider.dart';
import 'package:ecommerce/features/profile/presentation/screens/account_screens.dart';
import 'package:ecommerce/features/profile/presentation/screens/help_center_screen.dart';
import 'package:ecommerce/features/notifications/presentation/screens/notifications_screen.dart';
import 'package:ecommerce/features/profile/presentation/widgets/settings_widgets.dart';
import 'package:ecommerce/shared/widgets/shimmers.dart';
import 'package:ecommerce/features/checkout/presentation/screens/address_screens.dart';
import 'package:ecommerce/features/navigation/presentation/screens/customer_shell.dart';
import 'package:ecommerce/features/requests/presentation/screens/requests_screen.dart';
import 'package:ecommerce/features/wishlist/presentation/screens/wishlist_screen.dart';
import 'package:ecommerce/features/wishlist/presentation/view_models/wishlist_provider.dart';
import 'package:ecommerce/features/notifications/presentation/view_models/notification_provider.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final pad = Responsive.horizontalPadding(context);
    final unread = context.watch<NotificationProvider>().unread;
    final wishCount = context.watch<WishlistProvider>().items.length;
    final app = context.watch<AppProvider>();

    return Scaffold(
      appBar: AppBar(title: const Text('Settings'), automaticallyImplyLeading: false),
      body: ShimmerPull(
        onRefresh: () async {
          final notifications = context.read<NotificationProvider>();
          final wishlist = context.read<WishlistProvider>();
          await notifications.refreshCount();
          await wishlist.load(force: true);
        },
        shimmer: const ListShimmer(count: 6, leadingSize: 40, itemHeight: 64),
        child: MaxWidth(
        maxWidth: 760,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: EdgeInsets.fromLTRB(pad, 8, pad, 100),
          children: [
            const ProfileHeader(),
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
                  icon: IconlyLight.document,
                  title: 'Orders',
                  subtitle: 'Track and manage your orders',
                  onTap: () => CustomerTabs.of(context)?.select(CustomerTab.orders),
                ),
                SettingsTile(
                  icon: IconlyLight.heart,
                  title: 'Wishlist',
                  subtitle: wishCount == 0 ? 'Saved products' : '$wishCount saved product${wishCount == 1 ? '' : 's'}',
                  onTap: () => UI.push(context, const WishlistScreen()),
                ),
                SettingsTile(
                  icon: IconlyLight.notification,
                  title: 'Notifications',
                  subtitle: unread == 0 ? 'No unread notifications' : '$unread unread',
                  badge: unread,
                  onTap: () async {
                    await UI.push(context, const NotificationsScreen());
                    if (context.mounted) context.read<NotificationProvider>().refreshCount();
                  },
                ),
                SettingsTile(
                  icon: IconlyLight.info_square,
                  title: 'Help center',
                  subtitle: 'FAQs and contact',
                  onTap: () => UI.push(context, const HelpCenterScreen()),
                ),
              ],
            ),
            SettingsGroup(
              title: 'More',
              children: [
                SettingsTile(
                  icon: IconlyLight.location,
                  title: 'My addresses',
                  onTap: () => UI.push(context, const AddressesScreen()),
                ),
                SettingsTile(
                  icon: IconlyLight.paper,
                  title: 'My requests',
                  subtitle: 'Photo requests you have sent',
                  onTap: () => UI.push(context, const RequestsScreen()),
                ),
              ],
            ),
            const SettingsGroup(children: [LogoutTile(), DeleteAccountTile()]),
            const SizedBox(height: 20),
            Center(
              child: Text(
                app.companyName,
                style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, color: Theme.of(context).colorScheme.onSurfaceVariant, fontSize: 12),
              ),
            ),
          ],
        ),
        ),
      ),
    );
  }
}
