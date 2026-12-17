import 'dart:ui';

import 'package:flutter/material.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:iconly/iconly.dart';
import 'package:provider/provider.dart';

import 'package:ecommerce/core/cache/memory_cache.dart';
import 'package:ecommerce/core/di/app_graph.dart';
import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/features/requests/presentation/screens/create_request_screen.dart';
import 'package:ecommerce/features/home/presentation/screens/home_screen.dart';
import 'package:ecommerce/features/orders/presentation/screens/orders_screen.dart';
import 'package:ecommerce/features/profile/presentation/screens/settings_screen.dart';
import 'package:ecommerce/features/products/presentation/screens/shop_screen.dart';
import 'package:ecommerce/features/cart/presentation/view_models/cart_provider.dart';
import 'package:ecommerce/features/wishlist/presentation/view_models/wishlist_provider.dart';
import 'package:ecommerce/features/notifications/presentation/view_models/notification_provider.dart';

/// Lets inner screens switch the customer tab (e.g. "See all" → Shop).
class CustomerTabs extends InheritedWidget {
  const CustomerTabs({super.key, required this.select, required this.current, required super.child});

  final void Function(int index, {int? categoryId}) select;
  final ValueNotifier<int> current;

  static CustomerTabs? of(BuildContext context) => context.dependOnInheritedWidgetOfExactType<CustomerTabs>();

  @override
  bool updateShouldNotify(CustomerTabs oldWidget) => false;
}

class CustomerTab {
  static const home = 0;
  static const shop = 1;
  static const orders = 2;
  static const settings = 3;
}

/// Customer bottom navigation: Home, Shopping, Orders, Settings.
class CustomerShell extends StatefulWidget {
  const CustomerShell({super.key});

  @override
  State<CustomerShell> createState() => _CustomerShellState();
}

class _CustomerShellState extends State<CustomerShell> {
  final _current = ValueNotifier<int>(CustomerTab.home);
  final _shopKey = GlobalKey<ShopScreenState>();
  final _built = <int>{CustomerTab.home};
  CacheBus? _bus;

  @override
  void initState() {
    super.initState();
    _bus = context.read<AppGraph>().bus..addListener(_onLive);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      context.read<CartProvider>().load();
      context.read<NotificationProvider>().refreshCount();
      Future<void>.delayed(const Duration(milliseconds: 600), () {
        if (!mounted) return;
        context.read<WishlistProvider>().load();
        final graph = context.read<AppGraph>();
        graph.deliveryOptions.quote();
        graph.addresses.list();
        graph.payments.providers();
      });
    });
  }

  void _onLive() {
    if (!mounted) return;
    final prefix = _bus?.lastPrefix ?? '';
    if (prefix == 'notifications' || prefix == '*') {
      context.read<NotificationProvider>().refreshCount();
    }
  }

  @override
  void dispose() {
    _bus?.removeListener(_onLive);
    _current.dispose();
    super.dispose();
  }

  void _select(int index, {int? categoryId}) {
    if (index == CustomerTab.home) context.read<NotificationProvider>().refreshCount();
    setState(() {
      _built.add(index);
      _current.value = index;
    });
    if (index == CustomerTab.shop && categoryId != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        _shopKey.currentState?.selectCategory(categoryId);
      });
    }
  }

  void _create() => UI.push(context, const CreateRequestScreen());

  static const _items = [
    (icon: IconlyLight.home, active: IconlyBold.home, label: 'Home'),
    (icon: IconlyLight.bag, active: IconlyBold.bag, label: 'Shopping'),
    (icon: IconlyLight.document, active: IconlyBold.document, label: 'Orders'),
    (icon: IconlyLight.setting, active: IconlyBold.setting, label: 'Settings'),
  ];

  Widget _icon(int i, bool selected) {
    final item = _items[i];
    return Icon(selected ? item.active : item.icon);
  }

  @override
  Widget build(BuildContext context) {
    final index = _current.value;
    final pages = IndexedStack(
      index: index,
      children: [
        const HomeScreen(),
        _built.contains(CustomerTab.shop) ? ShopScreen(key: _shopKey) : const SizedBox.shrink(),
        _built.contains(CustomerTab.orders) ? OrdersScreen(tabIndex: CustomerTab.orders, current: _current) : const SizedBox.shrink(),
        _built.contains(CustomerTab.settings) ? const SettingsScreen() : const SizedBox.shrink(),
      ],
    );

    final body = CustomerTabs(select: _select, current: _current, child: pages);

    if (Responsive.useRail(context)) {
      return Scaffold(
        body: Row(
          children: [
            NavigationRail(
              selectedIndex: index,
              onDestinationSelected: _select,
              labelType: NavigationRailLabelType.all,
              indicatorColor: AppColors.primaryLight,
              selectedIconTheme: IconThemeData(color: AppColors.primary),
              selectedLabelTextStyle: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, color: AppColors.primary, fontWeight: FontWeight.w600),
              trailing: Expanded(
                child: Align(
                  alignment: Alignment.bottomCenter,
                  child: Padding(padding: const EdgeInsets.only(bottom: 12), child: _CreateButton(onPressed: _create)),
                ),
              ),
              destinations: [
                for (var i = 0; i < _items.length; i++)
                  NavigationRailDestination(
                    icon: _icon(i, false),
                    selectedIcon: _icon(i, true),
                    label: Text(_items[i].label),
                  ),
              ],
            ),
            const VerticalDivider(width: 1),
            Expanded(child: body),
          ],
        ),
      );
    }

    return Scaffold(
      resizeToAvoidBottomInset: false,
      body: Stack(
        children: [
          body,
          Positioned(
            left: 16,
            right: 16,
            bottom: MediaQuery.paddingOf(context).bottom + 10,
            child: _GlassNavBar(
              items: _items,
              current: index,
              onSelect: _select,
              onCreate: _create,
            ),
          ),
        ],
      ),
    );
  }
}

class _GlassNavBar extends StatelessWidget {
  const _GlassNavBar({
    required this.items,
    required this.current,
    required this.onSelect,
    required this.onCreate,
  });

  final List<({IconData icon, IconData active, String label})> items;
  final int current;
  final void Function(int index) onSelect;
  final VoidCallback onCreate;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Row(
      children: [
        Expanded(
          child: Container(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(40),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: isDark ? 0.28 : 0.10),
                  blurRadius: 18,
                  offset: const Offset(0, 8),
                ),
              ],
            ),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(40),
              child: BackdropFilter(
                filter: ImageFilter.blur(sigmaX: 22, sigmaY: 22),
                child: Container(
                  height: 64,
                  padding: const EdgeInsets.symmetric(horizontal: 6),
                  decoration: BoxDecoration(
                    color: Color(0xfff9ecd3).withValues(alpha: isDark ? 0.16 : 0.82),
                    borderRadius: BorderRadius.circular(40),
                    border: Border.all(color: Colors.white.withValues(alpha: isDark ? 0.14 : 0.7)),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                    children: [
                      for (var i = 0; i < items.length; i++)
                        _NavChip(
                          icon: current == i ? items[i].active : items[i].icon,
                          label: items[i].label,
                          selected: current == i,
                          onTap: () => onSelect(i),
                        ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
        const SizedBox(width: 12),
        _CreateButton(onPressed: onCreate),
      ],
    );
  }
}

class _NavChip extends StatelessWidget {
  const _NavChip({required this.icon, required this.label, required this.selected, required this.onTap});

  final IconData icon;
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final color = selected ? AppColors.primary : const Color(0xFFC4C0B8);
    return GestureDetector(
      onTap: onTap,
      behavior: HitTestBehavior.opaque,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 8),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 22, color: color),
            if (selected) ...[
              const SizedBox(width: 5),
              Text(
                label,
                style: const TextStyle(
                  fontFamily: AppFonts.family,
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: AppColors.primary,
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _CreateButton extends StatelessWidget { 
  const _CreateButton({required this.onPressed});

  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Color(0xfff9ecd3),
      shape: const CircleBorder(),
      elevation: 4,
      shadowColor: AppColors.primary.withValues(alpha: 0.35),
      child: InkWell(
        customBorder: const CircleBorder(),
        onTap: onPressed,
        child: const SizedBox(
          width: 58,
          height: 58,
          child: Icon(Icons.add, color: AppColors.primary, size: 30),
        ),
      ),
    );
  }
}
