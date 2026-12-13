import 'package:flutter/material.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:iconly/iconly.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/utils/formatters.dart';
import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/shared/widgets/common.dart';
import 'package:ecommerce/shared/widgets/shimmers.dart';
import 'package:ecommerce/features/products/data/models/product.dart';
import 'package:ecommerce/features/products/data/models/review.dart';
import 'package:ecommerce/core/network/paged.dart';
import 'package:ecommerce/core/di/app_graph.dart';

/// Average rating with the number of reviews.
class RatingSummary extends StatelessWidget {
  const RatingSummary({super.key, required this.product});
  final Product product;

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    return SurfaceCard(
      child: Row(
        children: [
          Text(
            product.ratingAverage.toStringAsFixed(1),
            style: const TextStyle(fontFamily: AppFonts.family, fontSize: 36, fontWeight: AppFonts.title),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                RatingStars(rating: product.ratingAverage, size: 22),
                const SizedBox(height: 4),
                Text(
                  product.ratingCount == 0
                      ? 'No ratings yet'
                      : 'Based on ${product.ratingCount} review${product.ratingCount == 1 ? '' : 's'}',
                  style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, color: muted),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class ReviewTile extends StatelessWidget {
  const ReviewTile({super.key, required this.review, this.isMine = false, this.onEdit});

  final Review review;
  final bool isMine;
  final VoidCallback? onEdit;

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    final name = review.customerName ?? 'Customer';
    return SurfaceCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Avatar(initials: name.isEmpty ? '?' : name[0].toUpperCase(), size: 36),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Flexible(
                          child: Text(name,
                              maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, fontWeight: FontWeight.w600)),
                        ),
                        if (isMine) ...[
                          const SizedBox(width: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                            decoration: BoxDecoration(color: AppColors.primaryLight, borderRadius: BorderRadius.circular(6)),
                            child: Text('You', style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, color: AppColors.primary, fontSize: 10, fontWeight: FontWeight.w600)),
                          ),
                        ],
                      ],
                    ),
                    Text(Fmt.timeAgo(review.createdAt), style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, color: muted, fontSize: 12)),
                  ],
                ),
              ),
              RatingStars(rating: review.rating.toDouble(), size: 15),
              if (onEdit != null)
                IconButton(onPressed: onEdit, icon: const Icon(IconlyLight.edit, size: 18), tooltip: 'Edit'),
            ],
          ),
          if (review.title != null) ...[
            const SizedBox(height: 10),
            Text(review.title!, style: const TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, fontWeight: FontWeight.w600)),
          ],
          if (review.comment != null) ...[
            const SizedBox(height: 6),
            Text(review.comment!, style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, color: muted, height: 1.45)),
          ],
        ],
      ),
    );
  }
}

/// Every review of a product, newest first, loaded page by page.
class ReviewsScreen extends StatefulWidget {
  const ReviewsScreen({super.key, required this.product});
  final Product product;

  @override
  State<ReviewsScreen> createState() => _ReviewsScreenState();
}

class _ReviewsScreenState extends State<ReviewsScreen> {
  final _scroll = ScrollController();
  final List<Review> _items = [];
  PageMeta? _meta;
  Review? _mine;
  bool _loading = true;
  bool _loadingMore = false;
  String? _error;
  late Product _product = widget.product;

  @override
  void initState() {
    super.initState();
    _scroll.addListener(() {
      if (_scroll.position.pixels > _scroll.position.maxScrollExtent - 300) _loadMore();
    });
    _load();
  }

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final results = await Future.wait([
        context.graph.products.reviews(widget.product.id),
        context.graph.reviews.mine().catchError((_) => <Review>[]),
        context.graph.products.get(widget.product.id),
      ]);
      final page = results[0] as Paged<Review>;
      if (!mounted) return;
      setState(() {
        _items
          ..clear()
          ..addAll(page.items);
        _meta = page.meta;
        _mine = (results[1] as List<Review>).where((r) => r.productId == widget.product.id).firstOrNull;
        _product = results[2] as Product;
      });
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    }
    if (mounted) setState(() => _loading = false);
  }

  Future<void> _loadMore() async {
    if (_loading || _loadingMore || !(_meta?.hasMore ?? false)) return;
    setState(() => _loadingMore = true);
    try {
      final page = await context.graph.products.reviews(widget.product.id, page: _meta!.page + 1);
      if (mounted) {
        setState(() {
          _items.addAll(page.items);
          _meta = page.meta;
        });
      }
    } catch (_) {}
    if (mounted) setState(() => _loadingMore = false);
  }

  Future<void> _write() async {
    final saved = await showReviewSheet(context, productId: widget.product.id, existing: _mine);
    if (saved == true) _load();
  }

  @override
  Widget build(BuildContext context) {
    final pad = Responsive.horizontalPadding(context);
    return Scaffold(
      appBar: AppBar(title: const Text('Reviews')),
      floatingActionButton: FloatingActionButton.extended(
        heroTag: 'write-review',
        onPressed: _write,
        icon: const Icon(IconlyLight.edit),
        label: Text(_mine == null ? 'Write a review' : 'Edit review'),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      ),
      body: _loading
          ? const ListShimmer(leadingSize: 36, itemHeight: 110)
          : _error != null
              ? ErrorState(message: _error!, onRetry: _load)
              : RefreshIndicator.noSpinner(
                  onRefresh: _load,
                  child: MaxWidth(
                    maxWidth: 800,
                    child: ListView(
                      controller: _scroll,
                      padding: EdgeInsets.fromLTRB(pad, pad, pad, 100),
                      children: [
                        Text(_product.name,
                            style: const TextStyle(fontFamily: AppFonts.family, fontSize: 16, fontWeight: AppFonts.title)),
                        const SizedBox(height: 12),
                        RatingSummary(product: _product),
                        const SizedBox(height: 16),
                        if (_items.isEmpty)
                          const EmptyState(
                            icon: IconlyLight.star,
                            title: 'No reviews yet',
                            message: 'Bought this product? Share your experience.',
                          ),
                        for (final review in _items) ...[
                          ReviewTile(
                            review: review,
                            isMine: review.id == _mine?.id,
                            onEdit: review.id == _mine?.id ? _write : null,
                          ),
                          const SizedBox(height: 10),
                        ],
                        if (_loadingMore) const ListShimmer(count: 2, leadingSize: 36, itemHeight: 90),
                      ],
                    ),
                  ),
                ),
    );
  }
}

/// Bottom sheet to add, edit or delete the customer's review.
/// Returns true when something was saved.
Future<bool?> showReviewSheet(BuildContext context, {required int productId, Review? existing}) {
  return showModalBottomSheet<bool>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    constraints: const BoxConstraints(maxWidth: 560),
    builder: (_) => _ReviewSheet(productId: productId, existing: existing),
  );
}

class _ReviewSheet extends StatefulWidget {
  const _ReviewSheet({required this.productId, this.existing});
  final int productId;
  final Review? existing;

  @override
  State<_ReviewSheet> createState() => _ReviewSheetState();
}

class _ReviewSheetState extends State<_ReviewSheet> {
  late int _rating = widget.existing?.rating ?? 0;
  late final _title = TextEditingController(text: widget.existing?.title ?? '');
  late final _comment = TextEditingController(text: widget.existing?.comment ?? '');
  bool _saving = false;
  bool _deleting = false;

  static const _labels = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

  @override
  void dispose() {
    _title.dispose();
    _comment.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (_rating == 0) {
      UI.toast(context, 'Tap the stars to choose a rating', error: true);
      return;
    }
    setState(() => _saving = true);
    try {
      if (widget.existing == null) {
        await context.graph.reviews.create(
          productId: widget.productId,
          rating: _rating,
          title: _title.text.trim(),
          comment: _comment.text.trim(),
        );
      } else {
        await context.graph.reviews.update(widget.existing!.id,
            rating: _rating, title: _title.text.trim(), comment: _comment.text.trim());
      }
      if (!mounted) return;
      UI.toast(context, 'Thanks for your review!');
      Navigator.pop(context, true);
    } catch (e) {
      if (mounted) UI.toast(context, e.toString(), error: true);
    }
    if (mounted) setState(() => _saving = false);
  }

  Future<void> _delete() async {
    final ok = await UI.confirm(context,
        title: 'Delete review', message: 'Remove your review of this product?', confirmText: 'Delete', destructive: true);
    if (!ok || !mounted) return;
    setState(() => _deleting = true);
    try {
      await context.graph.reviews.delete(widget.existing!.id);
      if (mounted) Navigator.pop(context, true);
    } catch (e) {
      if (mounted) UI.toast(context, e.toString(), error: true);
    }
    if (mounted) setState(() => _deleting = false);
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.fromLTRB(20, 12, 20, MediaQuery.viewInsetsOf(context).bottom + 20),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(color: Theme.of(context).dividerColor, borderRadius: BorderRadius.circular(4)),
              ),
            ),
            const SizedBox(height: 16),
            Text(widget.existing == null ? 'Rate this product' : 'Edit your review',
                textAlign: TextAlign.center,
                style: const TextStyle(fontFamily: AppFonts.family, fontSize: 22, fontWeight: AppFonts.title)),
            const SizedBox(height: 16),
            Center(child: RatingStars(rating: _rating.toDouble(), size: 40, onChanged: (v) => setState(() => _rating = v))),
            const SizedBox(height: 4),
            Text(_labels[_rating],
                textAlign: TextAlign.center, style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, color: AppColors.primary, fontWeight: FontWeight.w600)),
            const SizedBox(height: 16),
            TextField(
              controller: _title,
              maxLength: 160,
              decoration: const InputDecoration(labelText: 'Title (optional)', counterText: ''),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _comment,
              maxLines: 4,
              maxLength: 5000,
              decoration: const InputDecoration(labelText: 'Your review (optional)', alignLabelWithHint: true),
            ),
            const SizedBox(height: 12),
            AppButton(
              label: widget.existing == null ? 'Submit review' : 'Save changes',
              loading: _saving,
              loadingLabel: 'Saving...',
              onPressed: _deleting ? null : _save,
            ),
            if (widget.existing != null) ...[
              const SizedBox(height: 8),
              TextButton.icon(
                onPressed: _saving || _deleting ? null : _delete,
                style: TextButton.styleFrom(foregroundColor: AppColors.error),
                icon: const Icon(IconlyLight.delete),
                label: _deleting ? const ShimmerText('Deleting...', color: AppColors.error) : const Text('Delete review'),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
