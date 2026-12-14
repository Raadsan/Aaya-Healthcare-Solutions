import 'package:flutter/material.dart';
import 'package:iconly/iconly.dart';

import 'package:ecommerce/core/constants/app_config.dart';
import 'package:ecommerce/core/constants/asset_paths.dart';
import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:ecommerce/core/utils/formatters.dart';
import 'package:ecommerce/shared/widgets/shimmers.dart';

/// Network image with a shimmer while loading and the app placeholder if it fails.
class AppImage extends StatelessWidget {
  const AppImage(this.path, {super.key, this.fit = BoxFit.cover, this.radius = 0, this.width, this.height, this.icon});

  final String? path;
  final BoxFit fit;
  final double radius;
  final double? width;
  final double? height;
  final IconData? icon;

  Widget _placeholder() => Image.asset(
        AssetPaths.placeholder,
        width: width,
        height: height,
        fit: fit,
        errorBuilder: (_, _, _) => Container(
          width: width,
          height: height,
          color: AppColors.placeholder,
          alignment: Alignment.center,
          child: Icon(icon ?? IconlyLight.image, color: AppColors.textSecondaryLight, size: 28),
        ),
      );

  Widget _shimmer() {
    final box = ShimmerBox(width: width, height: height, radius: radius);
    return AppShimmer(child: width == null && height == null ? SizedBox.expand(child: box) : box);
  }

  @override
  Widget build(BuildContext context) {
    final url = AppConfig.imageUrl(path);
    final child = url == null
        ? _placeholder()
        : Image.network(
            url,
            width: width,
            height: height,
            fit: fit,
            gaplessPlayback: false,
            frameBuilder: (context, img, frame, sync) {
              if (sync) return img;
              return frame == null ? _shimmer() : img;
            },
            loadingBuilder: (context, img, progress) => progress == null ? img : _shimmer(),
            errorBuilder: (_, _, _) => _placeholder(),
          );
    return ClipRRect(borderRadius: BorderRadius.circular(radius), child: child);
  }
}

class Avatar extends StatelessWidget {
  const Avatar({super.key, this.imageUrl, required this.initials, this.size = 56});

  final String? imageUrl;
  final String initials;
  final double size;

  @override
  Widget build(BuildContext context) {
    return Image.asset('images/aayaIcon.png', width: size, height: size, fit: BoxFit.cover);
  }
}

class EmptyState extends StatelessWidget {
  const EmptyState({super.key, required this.icon, required this.title, this.message, this.action});

  final IconData icon;
  final String title;
  final String? message;
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(color: AppColors.primaryLight, shape: BoxShape.circle),
              child: Icon(icon, size: 44, color: AppColors.primary),
            ),
            const SizedBox(height: 20),
            Text(title, textAlign: TextAlign.center, style: const TextStyle(fontFamily: AppFonts.family, fontSize: 16, fontWeight: AppFonts.title)),
            if (message != null) ...[
              const SizedBox(height: 8),
              Text(message!, textAlign: TextAlign.center, style: TextStyle(fontFamily: AppFonts.family, fontSize: 14, fontWeight: AppFonts.body, color: muted)),
            ],
            if (action != null) ...[const SizedBox(height: 20), action!],
          ],
        ),
      ),
    );
  }
}

class ErrorState extends StatelessWidget {
  const ErrorState({super.key, required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return EmptyState(
      icon: IconlyLight.danger,
      title: 'Something went wrong',
      message: message,
      action: SizedBox(
        width: 160,
        child: OutlinedButton.icon(
          onPressed: onRetry,
          icon: const Icon(IconlyLight.swap),
          label: const Text('Try again'),
        ),
      ),
    );
  }
}

class SectionHeader extends StatelessWidget {
  const SectionHeader({super.key, required this.title, this.onSeeAll, this.padding});

  final String title;
  final VoidCallback? onSeeAll;
  final EdgeInsetsGeometry? padding;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: padding ?? EdgeInsets.zero,
      child: Row(
        children: [
          Expanded(
            child: Text(title, style: const TextStyle(fontFamily: AppFonts.family, fontSize: 13, fontWeight: FontWeight.w300)),
          ),
          if (onSeeAll != null)
            TextButton(
              onPressed: onSeeAll,
              style: TextButton.styleFrom(
                foregroundColor: AppColors.primary,
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                minimumSize: Size.zero,
                tapTargetSize: MaterialTapTargetSize.shrinkWrap,
              ),
              child: const Text(
                'See all',
                style: TextStyle(fontFamily: AppFonts.family, fontSize: 13, fontWeight: FontWeight.w400, color: AppColors.primary),
              ),
            ),
        ],
      ),
    );
  }
}

class StatusChip extends StatelessWidget {
  const StatusChip(this.status, {super.key, this.label});
  final String status;
  final String? label;

  @override
  Widget build(BuildContext context) {
    final color = AppColors.forStatus(status);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(color: color.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(20)),
      child: Text(
        label ?? Fmt.status(status),
        style: TextStyle(fontFamily: AppFonts.family, fontSize: 12, fontWeight: AppFonts.title, color: color),
      ),
    );
  }
}

class RatingStars extends StatelessWidget {
  const RatingStars({super.key, required this.rating, this.size = 16, this.onChanged});

  final double rating;
  final double size;
  final ValueChanged<int>? onChanged;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: List.generate(5, (i) {
        final value = i + 1;
        final icon = rating >= value
            ? Icons.star_rounded
            : rating >= value - 0.5
                ? Icons.star_half_rounded
                : Icons.star_outline_rounded;
        final star = Icon(icon, size: size, color: AppColors.star);
        if (onChanged == null) return star;
        return InkResponse(
          onTap: () => onChanged!(value),
          radius: size,
          child: Padding(padding: const EdgeInsets.all(4), child: star),
        );
      }),
    );
  }
}

class PriceText extends StatelessWidget {
  const PriceText({super.key, required this.price, this.oldPrice, this.size = 15});

  final double price;
  final double? oldPrice;
  final double size;

  @override
  Widget build(BuildContext context) {
    return Wrap(
      crossAxisAlignment: WrapCrossAlignment.center,
      spacing: 6,
      children: [
        Text(
          Fmt.money(price),
          style: TextStyle(fontFamily: AppFonts.family, fontSize: size, fontWeight: FontWeight.w700, color: AppColors.primary),
        ),
        if (oldPrice != null)
          Text(
            Fmt.money(oldPrice!),
            style: TextStyle(
              fontFamily: AppFonts.family,
              fontSize: size * 0.78,
              fontWeight: AppFonts.body,
              color: AppColors.strikePrice,
              decoration: TextDecoration.lineThrough,
            ),
          ),
      ],
    );
  }
}

/// Primary button that shows shimmering text while [loading].
class AppButton extends StatelessWidget {
  const AppButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.loading = false,
    this.loadingLabel = 'Please wait...',
    this.icon,
    this.outlined = false,
  });

  final String label;
  final VoidCallback? onPressed;
  final bool loading;
  final String loadingLabel;
  final IconData? icon;
  final bool outlined;

  @override
  Widget build(BuildContext context) {
    final content = loading
        ? ShimmerText(loadingLabel, color: outlined ? AppColors.primary : AppColors.onPrimary)
        : Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (icon != null) ...[Icon(icon, size: 20), const SizedBox(width: 8)],
              Flexible(child: Text(label, overflow: TextOverflow.ellipsis, style: const TextStyle(fontFamily: AppFonts.family, fontSize: 16, fontWeight: AppFonts.title))),
            ],
          );
    final action = loading ? () {} : onPressed;
    if (outlined) return OutlinedButton(onPressed: action, child: content);
    return ElevatedButton(onPressed: action, child: content);
  }
}

class QuantityStepper extends StatelessWidget {
  const QuantityStepper({super.key, required this.value, required this.onChanged, this.min = 1, this.max = 999, this.enabled = true});

  final int value;
  final ValueChanged<int> onChanged;
  final int min;
  final int max;
  final bool enabled;

  @override
  Widget build(BuildContext context) {
    final border = Theme.of(context).colorScheme.outline;
    Widget button(IconData icon, VoidCallback? onTap) => InkWell(
          onTap: enabled ? onTap : null,
          borderRadius: BorderRadius.circular(10),
          child: Padding(padding: const EdgeInsets.all(6), child: Icon(icon, size: 18)),
        );
    return Container(
      decoration: BoxDecoration(border: Border.all(color: border), borderRadius: BorderRadius.circular(12)),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          button(Icons.remove_rounded, value > min ? () => onChanged(value - 1) : null),
          ConstrainedBox(
            constraints: const BoxConstraints(minWidth: 28),
            child: Text('$value', textAlign: TextAlign.center, style: const TextStyle(fontFamily: AppFonts.family, fontSize: 14, fontWeight: AppFonts.title)),
          ),
          button(Icons.add_rounded, value < max ? () => onChanged(value + 1) : null),
        ],
      ),
    );
  }
}

/// Small counter bubble on top of an icon.
class CountBadge extends StatelessWidget {
  const CountBadge({super.key, required this.count, required this.child});
  final int count;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Badge(
      isLabelVisible: count > 0,
      backgroundColor: AppColors.discount,
      label: Text(count > 99 ? '99+' : '$count'),
      child: child,
    );
  }
}

/// Rounded surface used for grouped content.
class SurfaceCard extends StatelessWidget {
  const SurfaceCard({super.key, required this.child, this.padding = const EdgeInsets.all(16), this.onTap});

  final Widget child;
  final EdgeInsetsGeometry padding;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(onTap: onTap, child: Padding(padding: padding, child: child)),
    );
  }
}
