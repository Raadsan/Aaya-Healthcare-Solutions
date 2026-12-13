import 'package:flutter/material.dart';
import 'package:iconly/iconly.dart';

import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/shared/widgets/common.dart';
import 'package:ecommerce/features/products/presentation/widgets/product_card.dart';
import 'package:ecommerce/shared/widgets/shimmers.dart';
import 'package:ecommerce/features/products/data/models/product.dart';
import 'package:ecommerce/core/network/paged.dart';
import 'package:ecommerce/core/di/app_graph.dart';

/// Filters for a product listing.
class ProductQuery {
  const ProductQuery({this.search, this.categoryId, this.subcategoryId, this.featured, this.onSale, this.sort});

  final String? search;
  final int? categoryId;
  final int? subcategoryId;
  final bool? featured;
  final bool? onSale;
  final String? sort;

  ProductQuery copyWith({
    String? search,
    int? categoryId,
    bool clearCategory = false,
    int? subcategoryId,
    bool clearSubcategory = false,
    String? sort,
  }) =>
      ProductQuery(
        search: search ?? this.search,
        categoryId: clearCategory ? null : (categoryId ?? this.categoryId),
        subcategoryId: (clearCategory || clearSubcategory) ? null : (subcategoryId ?? this.subcategoryId),
        featured: featured,
        onSale: onSale,
        sort: sort ?? this.sort,
      );

  @override
  bool operator ==(Object other) =>
      other is ProductQuery &&
      other.search == search &&
      other.categoryId == categoryId &&
      other.subcategoryId == subcategoryId &&
      other.featured == featured &&
      other.onSale == onSale &&
      other.sort == sort;

  @override
  int get hashCode => Object.hash(search, categoryId, subcategoryId, featured, onSale, sort);
}

/// Infinite-scrolling product grid. Reloads when [query] changes.
class ProductBrowser extends StatefulWidget {
  const ProductBrowser({super.key, required this.query, this.header = const [], this.onRefresh, this.onLoading});

  final ProductQuery query;

  /// Slivers shown above the grid (filters, chips ...).
  final List<Widget> header;

  /// Extra refresh, such as reloading category chips, run with the product reload.
  final Future<void> Function()? onRefresh;

  /// True while a pull-to-refresh is replacing the list, so headers can shimmer too.
  final ValueChanged<bool>? onLoading;

  @override
  State<ProductBrowser> createState() => _ProductBrowserState();
}

class _ProductBrowserState extends State<ProductBrowser> {
  final _scroll = ScrollController();
  final List<Product> _items = [];
  PageMeta? _meta;
  bool _loading = true;
  bool _loadingMore = false;
  String? _error;
  int _request = 0;

  @override
  void initState() {
    super.initState();
    _scroll.addListener(_onScroll);
    _load();
  }

  @override
  void didUpdateWidget(covariant ProductBrowser oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.query != widget.query) _load();
  }

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  void _onScroll() {
    if (_scroll.position.pixels > _scroll.position.maxScrollExtent - 400) _loadMore();
  }

  Future<Paged<Product>> _fetch(int page, {bool force = false}) {
    final q = widget.query;
    return context.graph.products.list(
      page: page,
      limit: 20,
      search: q.search,
      categoryId: q.categoryId,
      subcategoryId: q.subcategoryId,
      featured: q.featured,
      onSale: q.onSale,
      sort: q.sort,
      force: force,
    );
  }

  Future<void> _load({bool force = false}) async {
    final request = ++_request;
    if (force || _items.isEmpty) {
      setState(() {
        _loading = true;
        _error = null;
      });
    }
    try {
      final result = await _fetch(1, force: force);
      if (request != _request || !mounted) return;
      setState(() {
        _items
          ..clear()
          ..addAll(ProductCard.available(result.items));
        _meta = result.meta;
      });
    } catch (e) {
      if (request == _request && mounted && _items.isEmpty) setState(() => _error = e.toString());
    }
    if (request == _request && mounted) setState(() => _loading = false);
  }

  Future<void> _loadMore() async {
    if (_loading || _loadingMore || !(_meta?.hasMore ?? false)) return;
    final request = _request;
    setState(() => _loadingMore = true);
    try {
      final result = await _fetch(_meta!.page + 1);
      if (request != _request || !mounted) return;
      setState(() {
        _items.addAll(ProductCard.available(result.items));
        _meta = result.meta;
      });
    } catch (_) {
      // Scrolling again retries.
    }
    if (mounted) setState(() => _loadingMore = false);
  }

  @override
  Widget build(BuildContext context) {
    final pad = Responsive.horizontalPadding(context);
    Widget body;
    if (_loading) {
      body = SliverPadding(padding: EdgeInsets.all(pad), sliver: const ProductGridShimmer(sliver: true));
    } else if (_error != null) {
      body = SliverFillRemaining(hasScrollBody: false, child: ErrorState(message: _error!, onRetry: _load));
    } else if (_items.isEmpty) {
      body = const SliverFillRemaining(
        hasScrollBody: false,
        child: EmptyState(icon: IconlyLight.bag, title: 'No products found', message: 'Try another search or category.'),
      );
    } else {
      body = SliverPadding(padding: EdgeInsets.all(pad), sliver: SliverProductGrid(products: _items));
    }

    return RefreshIndicator.noSpinner(
      onRefresh: () async {
        widget.onLoading?.call(true);
        try {
          await widget.onRefresh?.call();
          await _load(force: true);
        } finally {
          widget.onLoading?.call(false);
        }
      },
      child: CustomScrollView(
        controller: _scroll,
        physics: const AlwaysScrollableScrollPhysics(),
        slivers: [
          ...widget.header,
          body,
          if (_loadingMore)
            SliverPadding(
              padding: EdgeInsets.fromLTRB(pad, 0, pad, pad),
              sliver: const ProductGridShimmer(sliver: true, count: 2),
            ),
          const SliverToBoxAdapter(child: SizedBox(height: 90)),
        ],
      ),
    );
  }
}

const sortOptions = {
  'newest': 'Newest',
  'top': 'Best selling',
  'price_asc': 'Price: low to high',
  'price_desc': 'Price: high to low',
};

class SortButton extends StatelessWidget {
  const SortButton({super.key, required this.value, required this.onChanged});
  final String value;
  final ValueChanged<String> onChanged;

  @override
  Widget build(BuildContext context) {
    return PopupMenuButton<String>(
      tooltip: 'Sort',
      initialValue: value,
      onSelected: onChanged,
      icon: const Icon(IconlyLight.filter),
      itemBuilder: (_) => [
        for (final entry in sortOptions.entries)
          CheckedPopupMenuItem(value: entry.key, checked: entry.key == value, child: Text(entry.value)),
      ],
    );
  }
}
