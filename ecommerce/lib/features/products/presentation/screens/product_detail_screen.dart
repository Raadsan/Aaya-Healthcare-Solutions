import 'package:flutter/material.dart';
import 'package:iconly/iconly.dart';
import 'package:provider/provider.dart';
import 'package:share_plus/share_plus.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:ecommerce/core/utils/formatters.dart';
import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/features/profile/presentation/view_models/app_provider.dart';
import 'package:ecommerce/shared/widgets/common.dart';
import 'package:ecommerce/features/products/presentation/widgets/product_card.dart';
import 'package:ecommerce/shared/widgets/shimmers.dart';
import 'package:ecommerce/features/products/presentation/screens/product_list_screen.dart';
import 'package:ecommerce/features/products/presentation/screens/reviews_screen.dart';
import 'package:ecommerce/features/products/data/models/product.dart';
import 'package:ecommerce/features/products/data/models/review.dart';
import 'package:ecommerce/core/constants/so_messages.dart';
import 'package:ecommerce/features/products/presentation/view_models/product_detail_view_model.dart';
import 'package:ecommerce/features/cart/presentation/view_models/cart_provider.dart';
import 'package:ecommerce/features/checkout/presentation/screens/checkout_screen.dart';
import 'package:ecommerce/core/di/app_graph.dart';

class ProductDetailScreen extends StatefulWidget {
  const ProductDetailScreen({super.key, required this.productId, this.initial});

  final int productId;
  final Product? initial;

  @override
  State<ProductDetailScreen> createState() => _ProductDetailScreenState();
}

class _ProductDetailScreenState extends State<ProductDetailScreen> {
  ProductDetailViewModel? _model;
  final _galleryPage = PageController();
  int _image = 0;
  bool _busy = false;

  ProductDetailViewModel get _detail => _model!;

  @override
  void initState() {
    super.initState();
    final graph = context.graph;
    _model = ProductDetailViewModel(
      products: graph.products,
      reviews: graph.reviews,
      productId: widget.productId,
      initial: graph.products.peek(widget.productId) ?? widget.initial,
    )..addListener(_onModel);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _detail.load();
    });
  }

  void _onModel() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    _galleryPage.dispose();
    _model?.removeListener(_onModel);
    _model?.dispose();
    super.dispose();
  }

  Future<void> _toggleCart() async {
    if (_busy) return;
    final product = _detail.product!;
    final variantId = _detail.variant?.id;
    final cart = context.read<CartProvider>();
    final existing = cart.cart.items.where((item) => item.productId == product.id && item.variantId == variantId).firstOrNull;
    if (existing == null) {
      await _addToCart();
      return;
    }
    _busy = true;
    final pending = cart.remove(existing);
    UI.topToast(context, 'removed from cart', icon: Icons.remove_shopping_cart_outlined);
    pending.catchError((Object e) {
      if (mounted) UI.topToast(context, So.of(e), error: true);
    });
    _busy = false;
  }

  Future<void> _addToCart({bool buy = false}) async {
    if (_busy) return;
    final blocked = _detail.addBlocker;
    if (blocked != null) {
      UI.toast(context, blocked, error: true);
      return;
    }
    final product = _detail.product!;
    _busy = true;
    final pending = context.read<CartProvider>().add(
          productId: product.id,
          variantId: _detail.variant?.id,
          quantity: _detail.quantity,
          name: product.name,
          image: product.imageUrl,
          variantName: _detail.variant?.name,
          unitPrice: _detail.basePrice,
          discountPercent: product.discountPercent,
        );
    pending.catchError((Object e) {
      if (mounted) UI.toast(context, So.of(e), error: true);
    });
    if (buy) {
      UI.push(context, const CheckoutScreen());
    } else {
      UI.toast(context, So.addedToCart);
    }
    _busy = false;
  }

  void _share() {
    final company = context.read<AppProvider>().companyName;
    SharePlus.instance.share(ShareParams(subject: _detail.product!.name, text: _detail.shareText(company)));
  }

  Future<void> _writeReview() async {
    final saved = await showReviewSheet(context, productId: _detail.product!.id, existing: _detail.myReview);
    if (saved == true) _detail.load();
  }

  @override
  Widget build(BuildContext context) {
    final product = _detail.product;
    if (_detail.loading) {
      return Scaffold(appBar: AppBar(leading: const _BackButton()), body: const ProductDetailShimmer());
    }
    if (_detail.error != null && product == null) {
      return Scaffold(
        appBar: AppBar(leading: const _BackButton()),
        body: ErrorState(message: _detail.error!, onRetry: () => _detail.load(force: true)),
      );
    }
    return Scaffold(
      appBar: AppBar(
        leading: const _BackButton(),
        title: Text(product!.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontFamily: AppFonts.family, fontSize: 18, fontWeight: AppFonts.title,color: AppColors.primary)),
        actions: [
          IconButton(onPressed: _share, tooltip: 'Share', icon: const Icon(IconlyLight.send)),
          FavoriteButton(product: product, filledBackground: false, size: 22),
          const SizedBox(width: 4),
        ],
      ),
      body: _content(product),
      bottomNavigationBar: _bottomBar(product),
    );
  }

  Widget _content(Product product) {
    final pad = Responsive.horizontalPadding(context);
    return RefreshIndicator.noSpinner(
      onRefresh: () => _detail.load(force: true),
      child: ListView(
        padding: const EdgeInsets.fromLTRB(0, 8, 0, 16),
        children: [
          Padding(padding: EdgeInsets.symmetric(horizontal: pad), child: _gallery(product)),
          const SizedBox(height: 16),
          Padding(padding: EdgeInsets.symmetric(horizontal: pad), child: _info(product)),
          const SizedBox(height: 28),
          Padding(padding: EdgeInsets.symmetric(horizontal: pad), child: _reviewsSection(product)),
          if (_detail.related.isNotEmpty) ...[
            const SizedBox(height: 20),
            _related(product, pad),
          ],
        ],
      ),
    );
  }

 
  static const galleryThumbWidth = 46.0;
  static const galleryThumbHeight = 46.0;

  Widget _thumb(List<String> images, int i) {
    final active = i == _image;
    return GestureDetector(
      onTap: () {
        setState(() => _image = i);
        _galleryPage.animateToPage(i, duration: const Duration(milliseconds: 250), curve: Curves.easeOut);
      },
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        width: galleryThumbWidth,
        height: galleryThumbHeight,
        decoration: BoxDecoration(
          color: AppColors.white,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(color: active ? AppColors.primary : const Color(0xFFE7E4DE), width: 1.6),
        ),
        child: AppImage(images[i], fit: BoxFit.contain, radius: 7),
      ),
    );
  }

  Widget _gallery(Product product) {
    final images = product.gallery;
    final few = images.length <= 2;
    return SizedBox(
      height: 240,
      child: Stack(
        alignment: Alignment.center,
        children: [
          Positioned.fill(
            child: Container(
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18)),
              padding: EdgeInsets.fromLTRB(images.isEmpty ? 18 : galleryThumbWidth + 28, 18, 18, 18),
              child: images.isEmpty
                  ? const AppImage(null, fit: BoxFit.contain)
                  : PageView.builder(
                      controller: _galleryPage,
                      itemCount: images.length,
                      onPageChanged: (i) => setState(() => _image = i),
                      itemBuilder: (_, i) => AppImage(images[i], fit: BoxFit.contain),
                    ),
            ),
          ),
          if (images.isNotEmpty)
            Positioned(
              left: 12,
              top: 12,
              bottom: 12,
              width: galleryThumbWidth,
              child: few
                  ? Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        for (var i = 0; i < images.length; i++) ...[
                          if (i > 0) const SizedBox(height: 8),
                          _thumb(images, i),
                        ],
                      ],
                    )
                  : ListView.separated(
                      itemCount: images.length,
                      separatorBuilder: (_, _) => const SizedBox(height: 8),
                      itemBuilder: (_, i) => _thumb(images, i),
                    ),
            ),
        ],
      ),
    );
  }

  Widget _info(Product product) {
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    final score = product.ratingAverage == product.ratingAverage.roundToDouble()
        ? product.ratingAverage.toStringAsFixed(0)
        : product.ratingAverage.toStringAsFixed(1);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Icon(Icons.star_rounded, color: AppColors.star, size: 22),
            const SizedBox(width: 4),
            Text('$score/${product.ratingCount}', style: const TextStyle(fontFamily: AppFonts.family, fontSize: 14, fontWeight: AppFonts.title)),
            const Spacer(),
            QuantityStepper(
              value: _detail.quantity,
              max: _detail.maxQuantity,
              enabled: product.inStock,
              onChanged: _detail.setQuantity,
            ),
          ],
        ),
        const SizedBox(height: 12),
        Text(product.name, style: const TextStyle(fontFamily: AppFonts.family, fontSize: 22, fontWeight: AppFonts.title, height: 1.25)),
        if (product.blurb.isNotEmpty) ...[
          const SizedBox(height: 4),
          Text(product.blurb, style: TextStyle(fontFamily: AppFonts.family, fontSize: 13, fontWeight: AppFonts.body, color: muted)),
        ],
        if ((product.sku ?? '').isNotEmpty && product.sku!.toLowerCase() != product.slug.toLowerCase()) ...[
          const SizedBox(height: 4),
          Text('SKU: ${product.sku}', style: TextStyle(fontFamily: AppFonts.family, fontSize: 13, fontWeight: AppFonts.body, color: muted)),
        ],
        if (product.variants.isNotEmpty) ...[
          const SizedBox(height: 16),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final v in product.variants)
                ChoiceChip(
                  label: Text(v.name, style: TextStyle(fontFamily: AppFonts.family, fontSize: 13, fontWeight: AppFonts.body, color: _detail.variant?.id == v.id ? AppColors.onPrimary : null)),
                  selected: _detail.variant?.id == v.id,
                  showCheckmark: false,
                  onSelected: v.stockQuantity <= 0 ? null : (_) => _detail.selectVariant(v),
                ),
            ],
          ),
        ],
        if (product.fullDescription.isNotEmpty && product.fullDescription != product.blurb) ...[
          const SizedBox(height: 10),
          Text(
            product.fullDescription,
            textAlign: TextAlign.justify,
            style: TextStyle(fontFamily: AppFonts.family, fontSize: 14, fontWeight: AppFonts.body, color: muted, height: 1.5),
          ),
        ],
      ],
    );
  }

  Widget _related(Product product, double pad) {
    final phone = Responsive.isPhone(context);
    final cardWidth = phone ? ProductCard.defaultWidth : ProductCard.defaultWidth + 16;
    final cardHeight = phone ? ProductCard.defaultHeight : ProductCard.defaultHeight + 20;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SectionHeader(
          title: 'Related product',
          padding: EdgeInsets.fromLTRB(pad, 0, pad - 4, 8),
          onSeeAll: product.categoryId == null
              ? null
              : () => UI.push(
                    context,
                    ProductListScreen(
                      title: product.categoryName ?? 'Related product',
                      categoryId: product.categoryId,
                    ),
                  ),
        ),
        ProductStrip(products: _detail.related, cardWidth: cardWidth, cardHeight: cardHeight),
      ],
    );
  }

  Review? _latestReview(Product product) {
    final reviews = product.reviews;
    if (reviews.isEmpty) return null;
    final dated = reviews.where((review) => review.createdAt != null).toList()
      ..sort((a, b) => b.createdAt!.compareTo(a.createdAt!));
    return dated.isNotEmpty ? dated.first : reviews.last;
  }

  Widget _reviewsSection(Product product) {
    final latest = _latestReview(product);
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    final writeLabel = _detail.myReview == null ? 'Write a review' : 'Edit your review';
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Flexible(
              child: Text(
                'Ratings & reviews',
                style: TextStyle(fontFamily: AppFonts.family, fontSize: 14, fontWeight: FontWeight.w400),
              ),
            ),
            TextButton(onPressed: _writeReview, child: Row(children: [
              Icon(IconlyLight.edit, size: 15),
              Text(
                writeLabel,
                style: const TextStyle(fontFamily: AppFonts.family, fontSize: 12, fontWeight: FontWeight.w500),
              ),
            ],)),
          ],
        ),
        const SizedBox(height: 12),
        if (latest == null)
          Text(
            'Be the first to review this product.',
            style: TextStyle(fontFamily: AppFonts.family, fontSize: 14, fontWeight: AppFonts.body, color: muted),
          )
        else ...[
          Align(
            alignment: Alignment.centerRight,
            child: TextButton(
              onPressed: () => UI.push(context, ReviewsScreen(product: product)),
              child: const Text(
                'See all',
                style: TextStyle(fontFamily: AppFonts.family, fontSize: 13, fontWeight: FontWeight.w600, color: AppColors.primary),
              ),
            ),
          ),
          ReviewTile(review: latest, isMine: latest.id == _detail.myReview?.id),
          
        ],
      ],
    );
  }

  Widget _bottomBar(Product product) {
    final variantId = _detail.variant?.id;
    final inCart = context.select<CartProvider, bool>(
      (cart) => cart.cart.items.any((item) => item.productId == product.id && item.variantId == variantId),
    );
    final total = product.discounted(_detail.basePrice) * _detail.quantity;
    return SafeArea(
      child: Container(
        padding: EdgeInsets.fromLTRB(Responsive.horizontalPadding(context), 12, Responsive.horizontalPadding(context), 12),
        decoration: BoxDecoration(
          color: Theme.of(context).colorScheme.surface,
          border: Border(top: BorderSide(color: Theme.of(context).dividerColor)),
        ),
        child: Row(
          children: [
            Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Total', style: TextStyle(fontFamily: AppFonts.family, fontSize: 13, fontWeight: AppFonts.body, color: Theme.of(context).colorScheme.onSurfaceVariant)),
                Text(Fmt.money(total), style: const TextStyle(color: AppColors.primary, fontFamily: AppFonts.family, fontSize: 22, fontWeight: AppFonts.title)),
              ],
            ),
            const SizedBox(width: 12),
            if (!product.inStock)
              Expanded(
                child: FilledButton(
                  style: FilledButton.styleFrom(
                    backgroundColor: AppColors.secondary,
                    foregroundColor: AppColors.onSecondary,
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
                  ),
                  onPressed: null,
                  child: const Text(So.outOfStock, style: TextStyle(fontFamily: AppFonts.family, fontSize: 16, fontWeight: AppFonts.title)),
                ),
              )
            else ...[
              Expanded(
                child: OutlinedButton(
                  style: OutlinedButton.styleFrom(
                    foregroundColor: const Color(0xFF161616),
                    side: const BorderSide(color: Color(0xFF161616)),
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
                  ),
                  onPressed: _toggleCart,
                  child: Text(inCart ? 'Remove cart' : 'Add to Cart', style: const TextStyle(fontFamily: AppFonts.family, fontSize: 15, fontWeight: AppFonts.title)),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: FilledButton(
                  style: FilledButton.styleFrom(
                    backgroundColor: AppColors.primary,
                    foregroundColor: AppColors.white,
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
                  ),
                  onPressed: () => _addToCart(buy: true),
                  child: const Text('Buy now', style: TextStyle(fontFamily: AppFonts.family, fontSize: 15, fontWeight: AppFonts.title, color: AppColors.white)),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _BackButton extends StatelessWidget {
  const _BackButton();

  @override
  Widget build(BuildContext context) {
    return IconButton(
      tooltip: 'Back',
      icon: const Icon(Icons.arrow_back_ios_new_rounded,size: 18,color: AppColors.primary,),
      onPressed: () => Navigator.of(context).maybePop(),
    );
  }
}
