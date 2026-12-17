import 'package:flutter/material.dart';
import 'package:iconly/iconly.dart';
import 'package:provider/provider.dart';

import 'package:ecommerce/core/constants/so_messages.dart';
import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/features/cart/presentation/view_models/cart_provider.dart';
import 'package:ecommerce/features/products/data/models/product.dart';
import 'package:ecommerce/features/products/presentation/screens/product_detail_screen.dart';
import 'package:ecommerce/features/wishlist/presentation/view_models/wishlist_provider.dart';
import 'package:ecommerce/shared/widgets/common.dart';

/// Heart button: tap once to save to the wishlist, tap again to remove.
class FavoriteButton extends StatelessWidget {
  const FavoriteButton({
    super.key,
    required this.product,
    this.size = 20,
    this.filledBackground = true,
  });

  final Product product;
  final double size;
  final bool filledBackground;

  @override
  Widget build(BuildContext context) {
    final saved = context.select<WishlistProvider, bool>(
      (w) => w.contains(product.id),
    );
    return Material(
      color: filledBackground
          ? Theme.of(context).colorScheme.surface.withValues(alpha: 0.92)
          : Colors.transparent,
      shape: const CircleBorder(),
      child: InkWell(
        customBorder: const CircleBorder(),
        onTap: () {
          final adding = !context.read<WishlistProvider>().contains(product.id);
          UI.topToast(
            context,
            adding ? So.addedToWishlist : So.removedFromWishlist,
            icon: adding ? IconlyBold.heart : IconlyLight.heart,
          );
          context.read<WishlistProvider>().toggle(product).catchError((
            Object e,
          ) {
            if (context.mounted) UI.topToast(context, So.of(e), error: true);
            return !adding;
          });
        },
        child: Padding(
          padding: const EdgeInsets.all(6),
          child: AnimatedSwitcher(
            duration: const Duration(milliseconds: 200),
            transitionBuilder: (child, anim) =>
                ScaleTransition(scale: anim, child: child),
            child: Icon(
              saved ? IconlyBold.heart : IconlyLight.heart,
              key: ValueKey(saved),
              size: size,
              color: saved
                  ? AppColors.favorite
                  : Theme.of(context).colorScheme.onSurfaceVariant,
            ),
          ),
        ),
      ),
    );
  }
}

class ProductCard extends StatelessWidget {
  const ProductCard({
    super.key,
    required this.product,
    this.width,
    this.height,
    this.imageWidth,
    this.imageHeight,
  });

  final Product product;
  final double? width;
  final double? height;
  final double? imageWidth;
  final double? imageHeight;

  /// Card and photo sizes are set separately. The card stays narrow.
  static const double defaultWidth = 156;
  static const double defaultHeight = 220;
  static const double defaultImageWidth = 132;
  static const double defaultImageHeight = 118;

  /// Listings only show products that can be bought.
  static List<Product> available(Iterable<Product> products) => [
    for (final product in products)
      if (product.inStock) product,
  ];

  void _toggleCart(BuildContext context) {
    if (product.variants.isNotEmpty) {
      UI.push(
        context,
        ProductDetailScreen(productId: product.id, initial: product),
      );
      return;
    }
    final cart = context.read<CartProvider>();
    final existing = cart.cart.items
        .where((item) => item.productId == product.id && item.variantId == null)
        .firstOrNull;
    final Future<void> pending;
    if (existing != null) {
      pending = cart.remove(existing);
      UI.topToast(
        context,
        'removed from cart',
        icon: Icons.remove_shopping_cart_outlined,
      );
    } else {
      pending = cart.add(
        productId: product.id,
        quantity: 1,
        name: product.name,
        image: product.imageUrl,
        unitPrice: product.price,
        discountPercent: product.discountPercent,
      );
      UI.topToast(context, So.addedToCart, icon: Icons.check);
    }
    pending.catchError((Object e) {
      if (context.mounted) UI.topToast(context, So.of(e), error: true);
    });
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final textPrimary = Theme.of(context).colorScheme.onSurface;
    final inCart = context.select<CartProvider, bool>(
      (cart) => cart.cart.items.any(
        (item) => item.productId == product.id && item.variantId == null,
      ),
    );
    final photoWidth = imageWidth ?? defaultImageWidth;
    final photoHeight = imageHeight ?? defaultImageHeight;

    return GestureDetector(
      onTap: () => UI.push(
        context,
        ProductDetailScreen(productId: product.id, initial: product),
      ),
      child: Container(
        width: width,
        height: height,
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(
          color: Theme.of(context).colorScheme.surface,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: const Color(0xFFE7E2DA)),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: isDark ? 0.22 : 0.06),
              blurRadius: 12,
              spreadRadius: 0,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: SizedBox(
                width: photoWidth,
                height: photoHeight,
                child: Stack(
                  children: [
                    Positioned.fill(
                      child: AppImage(
                        product.imageUrl,
                        radius: 12,
                        fit: BoxFit.contain,
                      ),
                    ),
                    if (product.hasDiscount)
                      Positioned(
                        left: 0,
                        top: 0,
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 7,
                            vertical: 3,
                          ),
                          decoration: BoxDecoration(
                            color: AppColors.discount,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            '-${product.discountPercent.toStringAsFixed(0)}%',
                            style: const TextStyle(
                              fontFamily: AppFonts.family,
                              fontSize: 10,
                              fontWeight: FontWeight.w600,
                              color: AppColors.white,
                            ),
                          ),
                        ),
                      ),
                    Positioned(
                      right: 0,
                      top: 0,
                      child: FavoriteButton(product: product, size: 16),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 8),
            Text(
              product.name,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontFamily: AppFonts.family,
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: textPrimary,
                height: 1.25,
              ),
            ),
            if (product.blurb.isNotEmpty) ...[
              const SizedBox(height: 4),
              Text(
                product.shortDescription ?? '',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontFamily: AppFonts.family,
                  fontSize: 12,
                  fontWeight: FontWeight.w400,
                  color: AppColors.strikePrice,
                  height: 1.25,
                ),
              ),
            ],
            const Spacer(),
            const SizedBox(height: 4),
            Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                Expanded(
                  child: PriceText(
                    price: product.finalPrice,
                    oldPrice: product.oldPrice,
                    size: 13,
                  ),
                ),
                const SizedBox(width: 6),
                Material(
                  color: AppColors.primary ,
                  shape: const CircleBorder(),
                  child: InkWell(
                    customBorder: const CircleBorder(),
                    onTap: () => _toggleCart(context),
                    child: SizedBox(
                      width: 30,
                      height: 30,
                      child: Icon(
                        inCart ? Icons.check : Icons.add,
                        size: 18,
                        color: AppColors.white,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

/// Responsive grid of products as a sliver with independent card height.
class SliverProductGrid extends StatelessWidget {
  const SliverProductGrid({
    super.key,
    required this.products,
    this.cardHeight = ProductCard.defaultHeight,
    this.filterInStock = true,
  });

  final List<Product> products;
  final double cardHeight;
  final bool filterInStock;

  @override
  Widget build(BuildContext context) {
    final visible = filterInStock ? ProductCard.available(products) : products;
    return SliverLayoutBuilder(
      builder: (context, constraints) {
        return SliverGrid(
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: Responsive.gridColumns(constraints.crossAxisExtent),
            mainAxisSpacing: 16,
            crossAxisSpacing: 14,
            mainAxisExtent: cardHeight,
          ),
          delegate: SliverChildBuilderDelegate(
            (_, i) => ProductCard(product: visible[i]),
            childCount: visible.length,
          ),
        );
      },
    );
  }
}

/// Horizontal strip of product cards with independent width and height.
class ProductStrip extends StatelessWidget {
  const ProductStrip({
    super.key,
    required this.products,
    this.cardWidth = ProductCard.defaultWidth,
    this.cardHeight = ProductCard.defaultHeight,
    this.padding,
  });

  final List<Product> products;
  final double cardWidth;
  final double cardHeight;
  final EdgeInsetsGeometry? padding;

  @override
  Widget build(BuildContext context) {
    final visible = ProductCard.available(products);
    return SizedBox(
      height: cardHeight + 20,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        clipBehavior: Clip.none,
        padding: padding ??
            EdgeInsets.symmetric(
              horizontal: Responsive.horizontalPadding(context),
              vertical: 8,
            ),
        itemCount: visible.length,
        separatorBuilder: (_, _) => const SizedBox(width: 14),
        itemBuilder: (_, i) => ProductCard(
          product: visible[i],
          width: cardWidth,
          height: cardHeight,
        ),
      ),
    );
  }
}
