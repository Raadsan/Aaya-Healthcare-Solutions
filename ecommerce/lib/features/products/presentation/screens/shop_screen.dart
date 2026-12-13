import 'dart:async';

import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/features/cart/presentation/screens/cart_screen.dart';
import 'package:ecommerce/features/cart/presentation/view_models/cart_provider.dart';
import 'package:flutter/material.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:iconly/iconly.dart';
import 'package:provider/provider.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/shared/widgets/common.dart';
import 'package:ecommerce/features/products/presentation/widgets/product_browser.dart';
import 'package:ecommerce/shared/widgets/shimmers.dart';
import 'package:ecommerce/features/categories/data/models/category.dart';
import 'package:ecommerce/core/di/app_graph.dart';

/// Every product, with search, category filter and sorting.
class ShopScreen extends StatefulWidget {
  const ShopScreen({super.key});

  @override
  State<ShopScreen> createState() => ShopScreenState();
}

class ShopScreenState extends State<ShopScreen> {
  final _search = TextEditingController();
  Timer? _debounce;
  List<Category> _categories = [];
  bool _loadingCategories = true;
  ProductQuery _query = const ProductQuery(sort: 'newest');

  @override
  void initState() {
    super.initState();
    final cached = context.graph.categories.peek();
    if (cached != null) {
      _categories = cached;
      _loadingCategories = false;
    }
    _loadCategories();
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _search.dispose();
    super.dispose();
  }

  Future<void> _loadCategories() async {
    final categories = context.graph.categories;
    try {
      final list = await categories.list();
      if (mounted) setState(() => _categories = list);
    } catch (_) {}
    if (mounted) setState(() => _loadingCategories = false);
  }

  /// Called by the shell when another screen opens Shop on a category.
  void selectCategory(int id) => setState(() => _query = _query.copyWith(categoryId: id, clearSubcategory: true));

  void _onSearch(String value) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 450), () {
      setState(() => _query = ProductQuery(
            search: value.trim(),
            categoryId: _query.categoryId,
            subcategoryId: _query.subcategoryId,
            sort: _query.sort,
          ));
    });
  }

  @override
  Widget build(BuildContext context) {
    final pad = Responsive.horizontalPadding(context);
    final selected = _categories.where((c) => c.id == _query.categoryId).firstOrNull;

    return Scaffold(
      body: SafeArea(
        child: MaxWidth(
          child: ProductBrowser(
            query: _query,
            onRefresh: _loadCategories,
            onLoading: (loading) {
              if (mounted) setState(() => _loadingCategories = loading);
            },
            header: [
              SliverPadding(
                padding: EdgeInsets.fromLTRB(pad, 4, pad, 12),
                sliver: SliverToBoxAdapter(
                  child: TextField(
                    controller: _search,
                    onChanged: _onSearch,
                    
                    textInputAction: TextInputAction.search,
                    decoration: InputDecoration(
                      hintText: 'Search products, brands...',
                      prefixIcon: const Icon(IconlyLight.search, size: 20),
                      filled: true,
                      fillColor: Color(0xFFF3EFE6),
                      contentPadding: EdgeInsets.symmetric(horizontal: 18, vertical: 14),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(28), borderSide: BorderSide.none),
                      enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(28), borderSide: BorderSide.none),
                      focusedBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(28),
                        borderSide: BorderSide(color: AppColors.secondary, width: 1.2),
                      ),
                      suffixIcon: ValueListenableBuilder(
                        valueListenable: _search,
                        builder: (_, value, _) => value.text.isEmpty
                            ? const SizedBox.shrink()
                            : IconButton(
                                icon: const Icon(Icons.close_rounded),
                                onPressed: () {
                                  _search.clear();
                                  _onSearch('');
                                },
                              ),
                      ),
                    ),
                  ),
                ),
              ),
              SliverToBoxAdapter(
                child: SizedBox(
                  height: 44,
                  child: _loadingCategories
                      ? AppShimmer(
                          child: ListView.separated(
                            scrollDirection: Axis.horizontal,
                            padding: EdgeInsets.symmetric(horizontal: pad),
                            itemCount: 6,
                            separatorBuilder: (_, _) => const SizedBox(width: 8),
                            itemBuilder: (_, _) => const ShimmerBox(width: 90, height: 40, radius: 30),
                          ),
                        )
                      : ListView(
                          scrollDirection: Axis.horizontal,
                          padding: EdgeInsets.symmetric(horizontal: pad),
                          children: [
                            _chip('All', _query.categoryId == null,
                                () => setState(() => _query = _query.copyWith(clearCategory: true))),
                            for (final c in _categories)
                              _chip(c.name, c.id == _query.categoryId,
                                  () => setState(() => _query = _query.copyWith(categoryId: c.id, clearSubcategory: true)),
                                  image: c.imageUrl),
                          ],
                        ),
                ),
              ),
              if (selected != null && selected.subcategories.isNotEmpty)
                SliverToBoxAdapter(
                  child: SizedBox(
                    height: 44,
                    child: ListView(
                      scrollDirection: Axis.horizontal,
                      padding: EdgeInsets.fromLTRB(pad, 8, pad, 0),
                      children: [
                        _chip('All ${selected.name}', _query.subcategoryId == null,
                            () => setState(() => _query = _query.copyWith(clearSubcategory: true)),
                            small: true),
                        for (final s in selected.subcategories)
                          _chip(s.name, s.id == _query.subcategoryId,
                              () => setState(() => _query = _query.copyWith(subcategoryId: s.id)),
                              small: true),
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

  Widget _chip(String label, bool selected, VoidCallback onTap, {String? image, bool small = false}) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: ChoiceChip(
        label: Text(label),
        selected: selected,
        showCheckmark: false,
        onSelected: (_) => onTap(),
        visualDensity: small ? VisualDensity.compact : null,
        avatar: image == null ? null : ClipOval(child: AppImage(image, width: 24, height: 24)),
        labelStyle: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, 
          color: selected ? AppColors.onPrimary : null,
          fontWeight: selected ? FontWeight.w600 : FontWeight.w400,
          fontSize: small ? 12 : 13,
        ),
      ),
    );
  }
}

class _ShopCartButton extends StatelessWidget {
  const _ShopCartButton();

  @override
  Widget build(BuildContext context) {
    final cartCount = context.watch<CartProvider>().count;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return CountBadge(
      count: cartCount,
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
          tooltip: 'Cart',
          padding: EdgeInsets.zero,
          onPressed: () {
            context.read<CartProvider>().load();
            UI.push(context, const CartScreen());
          },
          icon: Icon(IconlyLight.buy, size: 21, color: Theme.of(context).colorScheme.onSurface),
        ),
      ),
    );
  }
}
