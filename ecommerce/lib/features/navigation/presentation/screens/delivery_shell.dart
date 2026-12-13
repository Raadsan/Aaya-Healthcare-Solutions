import 'package:flutter/material.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:iconly/iconly.dart';
import 'package:provider/provider.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/shared/widgets/common.dart';
import 'package:ecommerce/features/notifications/presentation/screens/notifications_screen.dart';
import 'package:ecommerce/features/delivery/presentation/screens/deliveries_screen.dart';
import 'package:ecommerce/features/delivery/presentation/screens/delivery_detail_screen.dart';
import 'package:ecommerce/features/delivery/presentation/screens/delivery_home_screen.dart';
import 'package:ecommerce/features/delivery/presentation/screens/delivery_settings_screen.dart';
import 'package:ecommerce/features/notifications/data/models/app_notification.dart';
import 'package:ecommerce/features/delivery/data/models/delivery_assignment.dart';
import 'package:ecommerce/features/notifications/presentation/view_models/notification_provider.dart';

/// Delivery staff bottom navigation: Home, Deliveries, Notifications, Settings.
class DeliveryShell extends StatefulWidget {
  const DeliveryShell({super.key});

  @override
  State<DeliveryShell> createState() => DeliveryShellState();

  static DeliveryShellState? of(BuildContext context) => context.findAncestorStateOfType<DeliveryShellState>();
}

class DeliveryShellState extends State<DeliveryShell> {
  int _index = 0;
  final _deliveriesKey = GlobalKey<DeliveriesScreenState>();
  final _homeKey = GlobalKey<DeliveryHomeScreenState>();

  static const _items = [
    (icon: IconlyLight.home, active: IconlyBold.home, label: 'Home'),
    (icon: IconlyLight.send, active: IconlyBold.send, label: 'Deliveries'),
    (icon: IconlyLight.notification, active: IconlyBold.notification, label: 'Alerts'),
    (icon: IconlyLight.setting, active: IconlyBold.setting, label: 'Settings'),
  ];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => context.read<NotificationProvider>().refreshCount());
  }

  /// Switch tab; optionally open Deliveries on a status filter.
  void select(int index, {String? status}) {
    if (index == 1 && status != null) _deliveriesKey.currentState?.showStatus(status);
    if (index == 0) _homeKey.currentState?.reload();
    setState(() => _index = index);
  }

  /// Refresh lists after a delivery changes.
  void refreshAll() {
    _homeKey.currentState?.reload();
    _deliveriesKey.currentState?.reload();
  }

  void _openNotification(BuildContext context, AppNotification n) {
    // Delivery alerts point at an order; open its assignment from the list.
    select(1);
  }

  Widget _icon(int i, bool selected) {
    final icon = Icon(selected ? _items[i].active : _items[i].icon);
    if (i != 2) return icon;
    return CountBadge(count: context.watch<NotificationProvider>().unread, child: icon);
  }

  @override
  Widget build(BuildContext context) {
    final pages = IndexedStack(
      index: _index,
      children: [
        DeliveryHomeScreen(key: _homeKey),
        DeliveriesScreen(key: _deliveriesKey),
        NotificationsScreen(showBack: false, onOpen: _openNotification),
        const DeliverySettingsScreen(),
      ],
    );

    if (Responsive.useRail(context)) {
      return Scaffold(
        body: Row(
          children: [
            NavigationRail(
              selectedIndex: _index,
              onDestinationSelected: select,
              labelType: NavigationRailLabelType.all,
              indicatorColor: AppColors.primaryLight,
              selectedIconTheme: IconThemeData(color: AppColors.primary),
              selectedLabelTextStyle: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, color: AppColors.primary, fontWeight: FontWeight.w600),
              destinations: [
                for (var i = 0; i < _items.length; i++)
                  NavigationRailDestination(icon: _icon(i, false), selectedIcon: _icon(i, true), label: Text(_items[i].label)),
              ],
            ),
            const VerticalDivider(width: 1),
            Expanded(child: pages),
          ],
        ),
      );
    }

    return Scaffold(
      body: pages,
      bottomNavigationBar: NavigationBar(
        selectedIndex: _index,
        onDestinationSelected: select,
        indicatorColor: AppColors.primaryLight,
        destinations: [
          for (var i = 0; i < _items.length; i++)
            NavigationDestination(
              icon: _icon(i, false),
              selectedIcon: IconTheme(data: IconThemeData(color: AppColors.primary), child: _icon(i, true)),
              label: _items[i].label,
            ),
        ],
      ),
    );
  }
}

/// Opens a delivery and refreshes the lists if it changed.
Future<void> openDelivery(BuildContext context, DeliveryAssignment assignment) async {
  final changed = await UI.push<bool>(context, DeliveryDetailScreen(assignment: assignment));
  if (changed == true && context.mounted) DeliveryShell.of(context)?.refreshAll();
}
