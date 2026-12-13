import 'dart:async';

import 'package:flutter/material.dart';
import 'package:iconly/iconly.dart';
import 'package:provider/provider.dart';

import 'package:ecommerce/core/di/app_graph.dart';
import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/features/auth/presentation/view_models/auth_provider.dart';
import 'package:ecommerce/features/cart/presentation/screens/cart_screen.dart';
import 'package:ecommerce/features/cart/presentation/view_models/cart_provider.dart';
import 'package:ecommerce/features/categories/data/models/category.dart';
import 'package:ecommerce/features/home/data/models/advertisement.dart';
import 'package:ecommerce/features/home/presentation/view_models/home_view_model.dart';
import 'package:ecommerce/features/navigation/presentation/screens/customer_shell.dart';
import 'package:ecommerce/features/notifications/presentation/screens/notifications_screen.dart';
import 'package:ecommerce/features/notifications/presentation/view_models/notification_provider.dart';
import 'package:ecommerce/features/products/data/models/product.dart';
import 'package:ecommerce/features/products/presentation/screens/product_list_screen.dart';
import 'package:ecommerce/features/products/presentation/widgets/product_card.dart';
import 'package:ecommerce/features/profile/presentation/view_models/app_provider.dart';
import 'package:ecommerce/shared/widgets/common.dart';
import 'package:ecommerce/shared/widgets/shimmers.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  HomeViewModel? _model;
  HomeViewModel get _home => _model!;

  HomeSection<Category> get _categories => _home.categories;
  HomeSection<Advertisement> get _banners => _home.banners;
  HomeSection<Product> get _featured => _home.featured;
  HomeSection<Product> get _discounted => _home.discounted;
  HomeSection<Product> get _top => _home.top;

  @override
  void initState() {
    super.initState();
    final graph = context.read<AppGraph>();
    _model = HomeViewModel(bannersRepo: graph.banners, categoriesRepo: graph.categories, products: graph.products);
    _home.addListener(() {
      if (mounted) setState(() {});
    });
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _loadAll();
    });
  }

  @override
  void dispose() {
    _home.dispose();
    super.dispose();
  }

  Future<void> _loadAll({bool force = false}) async {
    final notifications = context.read<NotificationProvider>();
    await Future.wait([
      _home.load(force: force),
      notifications.load(),
    ]);
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user;
    final app = context.watch<AppProvider>();
    final unread = context.watch<NotificationProvider>().unread;
    final cartCount = context.watch<CartProvider>().count;
    final pad = Responsive.horizontalPadding(context);
    final firstName = (user?.fullName ?? '').split(' ').first;

    return Scaffold(
      body: SafeArea(
        child: MaxWidth(
          child: Column(
            children: [
              Padding(
                padding: EdgeInsets.fromLTRB(pad, 12, pad, 0),
                child: _header(
                  context,
                  firstName: firstName,
                  company: app.companyName,
                  imageUrl: user?.profileImage,
                  initials: user?.initials ?? '?',
                  unread: unread,
                  cartCount: cartCount,
                ),
              ),
              Expanded(
                child: RefreshIndicator.noSpinner(
                  onRefresh: () => _loadAll(force: true),
                  child: ListView(
                    scrollDirection: Axis.vertical,
                    physics: const AlwaysScrollableScrollPhysics(),
                    children: [
                      const SizedBox(height: 20),
                      _bannerSection(),
                      const SizedBox(height: 16),
                      ..._categorySection(pad),
                      ..._productSections(pad),
                      const SizedBox(height: 82),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _header(
    BuildContext context, {
    required String firstName,
    required String company,
    required String? imageUrl,
    required String initials,
    required int unread,
    required int cartCount,
  }) {
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    final tabs = CustomerTabs.of(context);

    return Row(
      children: [
        // Avatar(imageUrl: imageUrl, initials: initials, size: 46),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Hello, $firstName',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontFamily: AppFonts.family, fontSize: 16, fontWeight: FontWeight.w500),
              ),
              Text(
                'Welcome $company',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(fontFamily: AppFonts.family, fontSize: 12.5, fontWeight: FontWeight.w300, color: muted),
              ),
            ],
          ),
        ),
        _HeaderActionButton(
          icon: IconlyLight.buy,
          count: cartCount,
          tooltip: 'Cart',
          onPressed: () {
            context.read<CartProvider>().load();
            UI.push(
              context,
              CartScreen(onStartShopping: () => tabs?.select(CustomerTab.shop)),
            );
          },
        ),
        const SizedBox(width: 10),
        _HeaderActionButton(
          icon: IconlyLight.notification,
          count: unread,
          tooltip: 'Notifications',
          onPressed: () async {
            final notifications = context.read<NotificationProvider>();
            await UI.push(context, const NotificationsScreen());
            if (mounted) notifications.refreshCount();
          },
        ),
      ],
    );
  }

  Widget _bannerSection() {
    if (_banners.loading) return const BannerShimmer();
    if (_banners.items.isEmpty) return const SizedBox.shrink();
    return BannerCarousel(banners: _banners.items);
  }

  List<Widget> _categorySection(double pad) {
    if (_categories.loading) {
      return [
        SectionHeaderShimmer(padding: EdgeInsets.fromLTRB(pad, 0, pad - 4, 8)),
        const CategoryRowShimmer(),
      ];
    }
    if (_categories.items.isEmpty) return const [];
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return [
      SectionHeader(
        title: 'Categories',
        onSeeAll: () => CustomerTabs.of(context)?.select(CustomerTab.shop),
        padding: EdgeInsets.fromLTRB(pad, 0, pad - 4, 8),
      ),
      SizedBox(
        height: 96,
        child: ListView.separated(
          scrollDirection: Axis.horizontal,
          padding: EdgeInsets.symmetric(horizontal: pad),
          itemCount: _categories.items.length,
          separatorBuilder: (_, _) => const SizedBox(width: 14),
          itemBuilder: (_, i) {
            final category = _categories.items[i];
            return GestureDetector(
              onTap: () => UI.push(
                context,
                ProductListScreen(title: category.name, categoryId: category.id, category: category),
              ),
              child: SizedBox(
                width: 74,
                child: Column(
                  children: [
                    Container(
                      width: 68,
                      height: 68,
                     padding: EdgeInsets.all(7),
                      decoration: BoxDecoration(
                        color: Theme.of(context).colorScheme.surface,
                        borderRadius: BorderRadius.circular(14),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: isDark ? 0.2 : 0.04),
                            blurRadius: 8,
                            offset: const Offset(0, 3),
                          ),
                        ],
                      ),
                      child: AppImage(category.imageUrl, width: 68, height: 68, radius: 14, fit: BoxFit.cover),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      category.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      textAlign: TextAlign.center,
                      style: const TextStyle(fontFamily: AppFonts.family, fontSize: 12, fontWeight: FontWeight.w400),
                    ),
                  ],
                ),
              ),
            );
          },
        ),
      ),
    ];
  }

  List<Widget> _productSections(double pad) {
    final phone = Responsive.isPhone(context);
    final cardWidth = phone ? ProductCard.defaultWidth : ProductCard.defaultWidth + 16;
    final cardHeight = phone ? ProductCard.defaultHeight : ProductCard.defaultHeight + 20;
    final sections = [
       (title: 'Discount Products', section: _discounted, featured: null, onSale: true, sort: null),
        (title: 'Featured Products', section: _featured, featured: true, onSale: null, sort: null),
      (title: 'Top Products', section: _top, featured: false, onSale: false, sort: 'top'),
     
     
    ];
    if (sections.every((item) => item.section.loading)) {
      return [
        HorizontalProductsShimmer(cardWidth: cardWidth, cardHeight: cardHeight, showHeader: true),
      ];
    }
    return [
      for (final item in sections)
        ..._productSection(
          item.title,
          item.section,
          () => UI.push(
            context,
            ProductListScreen(title: item.title, featured: item.featured, onSale: item.onSale, sort: item.sort),
          ),
          pad,
          cardWidth,
          cardHeight,
        ),
    ];
  }

  List<Widget> _productSection(
    String title,
    HomeSection<Product> section,
    VoidCallback onSeeAll,
    double pad,
    double cardWidth,
    double cardHeight,
  ) {
    if (section.loading) {
      return [
        HorizontalProductsShimmer(cardWidth: cardWidth, cardHeight: cardHeight, showHeader: true),
      ];
    }
    final products = ProductCard.available(section.items);
    if (products.isEmpty) return const [];
    return [
      SectionHeader(
        title: title,
        onSeeAll: onSeeAll,
        padding: EdgeInsets.fromLTRB(pad, 8, pad - 4, 4),
      ),
      ProductStrip(products: products, cardWidth: cardWidth, cardHeight: cardHeight),
    ];
  }
}

class _HeaderActionButton extends StatelessWidget {
  const _HeaderActionButton({
    required this.icon,
    required this.count,
    required this.tooltip,
    required this.onPressed,
  });

  final IconData icon;
  final int count;
  final String tooltip;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return CountBadge(
      count: count,
      child: Container(
        width: 42,
        height: 42,
        decoration: BoxDecoration(
          color: Theme.of(context).colorScheme.surface,
          shape: BoxShape.circle,
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: isDark ? 0.24 : 0.06),
              blurRadius: 10,
              offset: const Offset(0, 3),
            ),
          ],
        ),
        child: IconButton(
          tooltip: tooltip,
          padding: EdgeInsets.zero,
          onPressed: onPressed,
          icon: Icon(icon, size: 21, color: Theme.of(context).colorScheme.onSurface),
        ),
      ),
    );
  }
}

/// Auto-sliding advertising banners.
class BannerCarousel extends StatefulWidget {
  const BannerCarousel({super.key, required this.banners});
  final List<Advertisement> banners;

  @override
  State<BannerCarousel> createState() => _BannerCarouselState();
}

class _BannerCarouselState extends State<BannerCarousel> {
  final _controller = PageController();
  Timer? _timer;
  int _page = 0;

  @override
  void initState() {
    super.initState();
    if (widget.banners.length > 1) {
      _timer = Timer.periodic(const Duration(seconds: 5), (_) {
        if (!_controller.hasClients) return;
        final next = (_page + 1) % widget.banners.length;
        _controller.animateToPage(next, duration: const Duration(milliseconds: 450), curve: Curves.easeOut);
      });
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final pad = Responsive.horizontalPadding(context);
    final height = Responsive.isPhone(context) ? 160.0 : 220.0;
    return Column(
      children: [
        SizedBox(
          height: height,
          child: PageView.builder(
            controller: _controller,
            itemCount: widget.banners.length,
            onPageChanged: (i) => setState(() => _page = i),
            itemBuilder: (context, i) {
              final banner = widget.banners[i];
              return Padding(
                padding: EdgeInsets.symmetric(horizontal: pad),
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    AppImage(banner.imageUrl, radius: 16),
                    if (banner.title.isNotEmpty)
                      Positioned(
                        left: 18,
                        right: 18,
                        bottom: 16,
                        child: Text(
                          banner.title,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontFamily: AppFonts.family,
                            fontSize: 18,
                            fontWeight: FontWeight.w600,
                            color: AppColors.white,
                          ),
                        ),
                      ),
                  ],
                ),
              );
            },
          ),
        ),
        if (widget.banners.length > 1) ...[
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: List.generate(widget.banners.length, (i) {
              final active = i == _page;
              return AnimatedContainer(
                duration: const Duration(milliseconds: 250),
                margin: const EdgeInsets.symmetric(horizontal: 4),
                width: 8,
                height: 8,
                decoration: BoxDecoration(
                  color: active ? AppColors.primary : AppColors.placeholder,
                  shape: BoxShape.circle,
                ),
              );
            }),
          ),
        ],
      ],
    );
  }
}
