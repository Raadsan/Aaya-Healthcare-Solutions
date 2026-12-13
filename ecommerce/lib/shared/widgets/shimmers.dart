import 'package:flutter/material.dart';
import 'package:shimmer/shimmer.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:ecommerce/core/utils/responsive.dart';

/// All loading states in the app use these shimmer placeholders,
/// shaped like the content they stand in for (no spinners).
class AppShimmer extends StatelessWidget {
  const AppShimmer({super.key, required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    return Shimmer.fromColors(
      baseColor: dark ? AppColors.shimmerBaseDark : AppColors.shimmerBaseLight,
      highlightColor: dark ? AppColors.shimmerHighlightDark : AppColors.shimmerHighlightLight,
      child: child,
    );
  }
}

class ShimmerBox extends StatelessWidget {
  const ShimmerBox({super.key, this.width, this.height, this.radius = 12, this.shape = BoxShape.rectangle});

  final double? width;
  final double? height;
  final double radius;
  final BoxShape shape;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: width,
      height: height,
      decoration: BoxDecoration(
        color: const Color(0xFFD9D4CC),
        shape: shape,
        borderRadius: shape == BoxShape.circle ? null : BorderRadius.circular(radius),
      ),
    );
  }
}

/// Same outline as ProductCard.
class ProductCardShimmer extends StatelessWidget {
  const ProductCardShimmer({super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE7E2DA)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: Theme.of(context).brightness == Brightness.dark ? 0.22 : 0.06),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
        child: const AppShimmer(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SizedBox(height: 118, width: double.infinity, child: ShimmerBox(radius: 12)),
            SizedBox(height: 10),
            ShimmerBox(height: 14, width: 110),
            SizedBox(height: 6),
            ShimmerBox(height: 14, width: 72),
            Spacer(),
            Row(
              children: [
                ShimmerBox(height: 16, width: 64),
                Spacer(),
                ShimmerBox(width: 28, height: 28, shape: BoxShape.circle),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

/// Grid of product placeholders that fits the available width.
class ProductGridShimmer extends StatelessWidget {
  const ProductGridShimmer({super.key, this.count = 6, this.sliver = false, this.cardHeight = 220});

  final int count;
  final bool sliver;
  final double cardHeight;

  @override
  Widget build(BuildContext context) {
    if (sliver) {
      return SliverLayoutBuilder(builder: (context, constraints) {
        return SliverGrid(
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: Responsive.gridColumns(constraints.crossAxisExtent),
            mainAxisSpacing: 16,
            crossAxisSpacing: 14,
            mainAxisExtent: cardHeight,
          ),
          delegate: SliverChildBuilderDelegate(
            (_, _) => const ProductCardShimmer(),
            childCount: count,
          ),
        );
      });
    }
    return LayoutBuilder(builder: (context, constraints) {
      return GridView.builder(
        padding: EdgeInsets.all(Responsive.horizontalPadding(context)),
        physics: const NeverScrollableScrollPhysics(),
        shrinkWrap: true,
        gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: Responsive.gridColumns(constraints.maxWidth),
          mainAxisSpacing: 16,
          crossAxisSpacing: 14,
          mainAxisExtent: cardHeight,
        ),
        itemCount: count,
        itemBuilder: (_, _) => const ProductCardShimmer(),
      );
    });
  }
}

class HorizontalProductsShimmer extends StatelessWidget {
  const HorizontalProductsShimmer({super.key, this.cardWidth = 156, this.cardHeight = 220, this.showHeader = false});
  final double cardWidth;
  final double cardHeight;
  final bool showHeader;

  @override
  Widget build(BuildContext context) {
    final pad = Responsive.horizontalPadding(context);
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (showHeader) SectionHeaderShimmer(padding: EdgeInsets.fromLTRB(pad, 8, pad - 4, 4)),
        SizedBox(
          height: cardHeight + 16,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            physics: const NeverScrollableScrollPhysics(),
            padding: EdgeInsets.symmetric(horizontal: pad, vertical: 8),
            itemCount: 4,
            separatorBuilder: (_, _) => const SizedBox(width: 14),
            itemBuilder: (_, _) => SizedBox(width: cardWidth, height: cardHeight, child: const ProductCardShimmer()),
          ),
        ),
      ],
    );
  }
}

class SectionHeaderShimmer extends StatelessWidget {
  const SectionHeaderShimmer({super.key, this.padding});
  final EdgeInsetsGeometry? padding;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: padding ?? EdgeInsets.zero,
      child: const AppShimmer(
        child: Row(
          children: [
            ShimmerBox(height: 16, width: 140),
            Spacer(),
            ShimmerBox(height: 14, width: 52),
          ],
        ),
      ),
    );
  }
}

class BannerShimmer extends StatelessWidget {
  const BannerShimmer({super.key, this.height = 160});
  final double height;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.symmetric(horizontal: Responsive.horizontalPadding(context)),
      child: AppShimmer(child: ShimmerBox(height: height, width: double.infinity, radius: 16)),
    );
  }
}

class CategoryRowShimmer extends StatelessWidget {
  const CategoryRowShimmer({super.key});

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 104,
      child: AppShimmer(
        child: ListView.separated(
          scrollDirection: Axis.horizontal,
          physics: const NeverScrollableScrollPhysics(),
          padding: EdgeInsets.symmetric(horizontal: Responsive.horizontalPadding(context)),
          itemCount: 8,
          separatorBuilder: (_, _) => const SizedBox(width: 14),
          itemBuilder: (_, _) => const Column(
            children: [
              ShimmerBox(width: 68, height: 68, radius: 14),
              SizedBox(height: 8),
              ShimmerBox(width: 56, height: 10),
            ],
          ),
        ),
      ),
    );
  }
}

/// Pull-to-refresh that swaps the page for [shimmer] until the reload finishes.
class ShimmerPull extends StatefulWidget {
  const ShimmerPull({super.key, required this.onRefresh, required this.shimmer, required this.child});

  final Future<void> Function() onRefresh;
  final Widget shimmer;
  final Widget child;

  @override
  State<ShimmerPull> createState() => _ShimmerPullState();
}

class _ShimmerPullState extends State<ShimmerPull> {
  bool _refreshing = false;

  Future<void> _refresh() async {
    setState(() => _refreshing = true);
    try {
      await widget.onRefresh();
    } finally {
      if (mounted) setState(() => _refreshing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return RefreshIndicator.noSpinner(
      onRefresh: _refresh,
      child: _refreshing
          ? ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              children: [widget.shimmer],
            )
          : widget.child,
    );
  }
}

/// Placeholder for list rows: orders, cart lines, notifications, deliveries.
class ListShimmer extends StatelessWidget {
  const ListShimmer({super.key, this.count = 6, this.itemHeight = 96, this.leadingSize = 64});

  final int count;
  final double itemHeight;
  final double leadingSize;

  @override
  Widget build(BuildContext context) {
    return AppShimmer(
      child: ListView.separated(
        padding: EdgeInsets.all(Responsive.horizontalPadding(context)),
        physics: const NeverScrollableScrollPhysics(),
        shrinkWrap: true,
        itemCount: count,
        separatorBuilder: (_, _) => const SizedBox(height: 12),
        itemBuilder: (_, _) => SizedBox(
          height: itemHeight,
          child: Row(
            children: [
              if (leadingSize > 0) ...[
                ShimmerBox(width: leadingSize, height: leadingSize, radius: 14),
                const SizedBox(width: 14),
              ],
              const Expanded(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    ShimmerBox(height: 14, width: double.infinity),
                    SizedBox(height: 8),
                    ShimmerBox(height: 12, width: 140),
                    SizedBox(height: 8),
                    ShimmerBox(height: 12, width: 80),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class ProductDetailShimmer extends StatelessWidget {
  const ProductDetailShimmer({super.key});

  @override
  Widget build(BuildContext context) {
    final pad = Responsive.horizontalPadding(context);
    return AppShimmer(
      child: ListView(
        physics: const NeverScrollableScrollPhysics(),
        padding: EdgeInsets.fromLTRB(pad, 8, pad, 24),
        children: const [
          SizedBox(height: 240, child: ShimmerBox(radius: 18)),
          SizedBox(height: 16),
          Row(
            children: [
              ShimmerBox(width: 18, height: 18, shape: BoxShape.circle),
              SizedBox(width: 6),
              ShimmerBox(height: 14, width: 48),
              Spacer(),
              ShimmerBox(height: 32, width: 96, radius: 12),
            ],
          ),
          SizedBox(height: 12),
          ShimmerBox(height: 22, width: 220),
          SizedBox(height: 8),
          ShimmerBox(height: 12, width: 90),
          SizedBox(height: 18),
          ShimmerBox(height: 16, width: 110),
          SizedBox(height: 8),
          ShimmerBox(height: 12, width: double.infinity),
          SizedBox(height: 6),
          ShimmerBox(height: 12, width: double.infinity),
          SizedBox(height: 6),
          ShimmerBox(height: 12, width: 180),
          SizedBox(height: 28),
          Row(
            children: [
              ShimmerBox(height: 16, width: 140),
              Spacer(),
              ShimmerBox(height: 28, width: 110, radius: 20),
            ],
          ),
          SizedBox(height: 12),
          ShimmerBox(height: 72, radius: 14),
          SizedBox(height: 28),
          ShimmerBox(height: 16, width: 130),
          SizedBox(height: 12),
          SizedBox(height: 210, child: ShimmerBox(radius: 16)),
        ],
      ),
    );
  }
}

/// Text that shimmers while an action is running, used inside buttons.
class ShimmerText extends StatelessWidget {
  const ShimmerText(this.text, {super.key, this.color});
  final String text;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final base = color ?? AppColors.onPrimary;
    return Shimmer.fromColors(
      baseColor: base.withValues(alpha: 0.45),
      highlightColor: base,
      child: Text(text, style: TextStyle(fontFamily: AppFonts.family, fontSize: 16, fontWeight: AppFonts.title, color: base)),
    );
  }
}
