import 'package:flutter/material.dart';
import 'package:iconly/iconly.dart';
import 'package:provider/provider.dart';

import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/shared/widgets/common.dart';
import 'package:ecommerce/features/products/presentation/widgets/product_card.dart';
import 'package:ecommerce/shared/widgets/shimmers.dart';
import 'package:ecommerce/features/wishlist/presentation/view_models/wishlist_provider.dart';

/// Products the customer saved with the heart button.
class WishlistScreen extends StatefulWidget {
  const WishlistScreen({super.key});

  @override
  State<WishlistScreen> createState() => _WishlistScreenState();
}

class _WishlistScreenState extends State<WishlistScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => context.read<WishlistProvider>().load());
  }

  @override
  Widget build(BuildContext context) {
    final wishlist = context.watch<WishlistProvider>();
    final pad = Responsive.horizontalPadding(context);
    Widget body;
    if (wishlist.loading && wishlist.items.isEmpty) {
      body = const ProductGridShimmer();
    } else if (wishlist.error != null && wishlist.items.isEmpty) {
      body = ErrorState(message: wishlist.error!, onRetry: wishlist.load);
    } else {
      body = ShimmerPull(
        onRefresh: () => wishlist.load(force: true),
        shimmer: const ProductGridShimmer(),
        child: wishlist.items.isEmpty
            ? ListView(
                physics: const AlwaysScrollableScrollPhysics(),
                children: [
                  SizedBox(
                    height: MediaQuery.sizeOf(context).height * 0.55,
                    child: const EmptyState(
                      icon: IconlyLight.heart,
                      title: 'Your wishlist is empty',
                      message: 'Tap the heart on any product to save it here.',
                    ),
                  ),
                ],
              )
            : CustomScrollView(
                physics: const AlwaysScrollableScrollPhysics(),
                slivers: [
                  SliverPadding(
                    padding: EdgeInsets.all(pad),
                    sliver: SliverProductGrid(products: wishlist.items, filterInStock: false),
                  ),
                ],
              ),
      );
    }
    return Scaffold(
      appBar: AppBar(title: Text('Wishlist (${wishlist.items.length})')),
      body: MaxWidth(child: body),
    );
  }
}
