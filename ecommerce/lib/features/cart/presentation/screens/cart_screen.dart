import 'package:flutter/material.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:iconly/iconly.dart';
import 'package:provider/provider.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/utils/formatters.dart';
import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/shared/widgets/common.dart';
import 'package:ecommerce/shared/widgets/shimmers.dart';
import 'package:ecommerce/features/checkout/presentation/screens/checkout_screen.dart';
import 'package:ecommerce/features/navigation/presentation/screens/customer_shell.dart';
import 'package:ecommerce/features/products/presentation/screens/product_detail_screen.dart';
import 'package:ecommerce/features/cart/data/models/cart.dart';
import 'package:ecommerce/features/cart/presentation/view_models/cart_provider.dart';

/// Everything the customer has put in their cart.
class CartScreen extends StatefulWidget {
  const CartScreen({super.key, this.onStartShopping});

  final VoidCallback? onStartShopping;

  @override
  State<CartScreen> createState() => _CartScreenState();
}

class _CartScreenState extends State<CartScreen> {
  final _selected = <int>{};
  final _seen = <int>{};

  void _align(Cart cart) {
    final ids = {for (final item in cart.items) item.id};
    _seen.removeWhere((id) => !ids.contains(id));
    _selected.removeWhere((id) => !ids.contains(id));
    for (final id in ids) {
      if (_seen.add(id)) _selected.add(id);
    }
  }

  void _toggle(int id) {
    setState(() {
      if (!_selected.remove(id)) _selected.add(id);
    });
  }

  @override
  Widget build(BuildContext context) {
    final cartState = context.watch<CartProvider>();
    final cart = cartState.cart;
    _align(cart);
    final pad = Responsive.horizontalPadding(context);
    final wide = Responsive.width(context) >= 900;

    Widget body;
    if (cartState.loading && !cartState.loaded) {
      body = const ListShimmer(count: 5);
    } else if (cartState.error != null && !cartState.loaded) {
      body = ErrorState(message: cartState.error!, onRetry: cartState.load);
    } else if (cart.isEmpty) {
      body = ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        children: [
          SizedBox(
            height: MediaQuery.sizeOf(context).height * 0.6,
            child: EmptyState(
              icon: IconlyLight.buy,
              title: 'Your cart is empty',
              message: 'Browse products and add what you need.',
              action: SizedBox(
                width: 200,
                child: AppButton(
                  label: 'Start shopping',
                  onPressed: () {
                    final tabs = CustomerTabs.of(context);
                    if (tabs != null) {
                      tabs.select(CustomerTab.shop);
                    } else {
                      Navigator.of(context).maybePop();
                      widget.onStartShopping?.call();
                    }
                  },
                ),
              ),
            ),
          ),
        ],
      );
    } else {
      final summary = _Summary(cart: cart, selected: _selected);
      final list = _CartList(cart: cart, pad: pad, selected: _selected, onToggle: _toggle);
      body = wide
          ? Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(flex: 3, child: list),
                SizedBox(width: 360, child: Padding(padding: EdgeInsets.fromLTRB(0, 8, pad, pad), child: summary)),
              ],
            )
          : list;
    }

    return Scaffold(
      appBar: AppBar(
        leading:IconButton(onPressed: () => Navigator.of(context).maybePop(), icon: Icon(Icons.arrow_back_ios_new_rounded,size: 18,color: AppColors.primary,),),
        title: const Text('My Cart', style: TextStyle(color: AppColors.primary, fontFamily: AppFonts.family, fontSize: 18, fontWeight: FontWeight.w600)),
      ),
      bottomNavigationBar: cart.isEmpty || (cartState.loading && !cartState.loaded) || wide
          ? null
          : Padding(
              padding: EdgeInsets.fromLTRB(pad, 0, pad, 12),
              child: _Summary(cart: cart, selected: _selected),
            ),
      body: ShimmerPull(
        onRefresh: () => cartState.load(force: true),
        shimmer: const ListShimmer(count: 5),
        child: MaxWidth(child: body),
      ),
    );
  }
}

class _CartList extends StatefulWidget {
  const _CartList({required this.cart, required this.pad, required this.selected, required this.onToggle});
  final Cart cart;
  final double pad;
  final Set<int> selected;
  final ValueChanged<int> onToggle;

  @override
  State<_CartList> createState() => _CartListState();
}

class _CartListState extends State<_CartList> {
  bool _editing = false;

  @override
  Widget build(BuildContext context) {
    final cart = widget.cart;
    final label = cart.items.length == 1 ? '1 item' : '${cart.items.length} item';
    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: EdgeInsets.fromLTRB(widget.pad, 8, widget.pad, 16),
      children: [
        Row(
          children: [
            Text('All ($label)', style: const TextStyle(fontFamily: AppFonts.family, fontSize: 15, fontWeight: FontWeight.w600)),
            const Spacer(),
            TextButton(
              onPressed: () => setState(() => _editing = !_editing),
              child: Text(
                _editing ? 'Done' : 'Edit',
                style: const TextStyle(fontFamily: AppFonts.family, fontSize: 14, fontWeight: FontWeight.w600, color: AppColors.primary),
              ),
            ),
          ],
        ),
        const SizedBox(height: 4),
        for (var i = 0; i < cart.items.length; i++) ...[
          _CartTile(
            item: cart.items[i],
            editing: _editing,
            selected: widget.selected.contains(cart.items[i].id),
            onToggle: () => widget.onToggle(cart.items[i].id),
          ),
          if (i < cart.items.length - 1) const SizedBox(height: 12),
        ],
      ],
    );
  }
}

class _CartTile extends StatelessWidget {
  const _CartTile({required this.item, required this.editing, required this.selected, required this.onToggle});
  final CartItem item;
  final bool editing;
  final bool selected;
  final VoidCallback onToggle;

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;

    void change(int qty) {
      context.read<CartProvider>().setQuantity(item, qty).catchError((Object e) {
        if (context.mounted) UI.toast(context, e.toString(), error: true);
      });
    }

    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surface,
        borderRadius: BorderRadius.circular(18),
        boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.05), blurRadius: 12, offset: const Offset(0, 4))],
      ),
      child: Row(
        children: [
          GestureDetector(
            onTap: onToggle,
            child: Icon(
              selected ? Icons.check_box_rounded : Icons.check_box_outline_blank_rounded,
              color: selected ? AppColors.primary : muted,
              size: 22,
            ),
          ),
          const SizedBox(width: 10),
          GestureDetector(
            onTap: () => UI.push(context, ProductDetailScreen(productId: item.productId)),
            child: AppImage(item.productImage, width: 64, height: 64, radius: 14),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(item.productName, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontFamily: AppFonts.family, fontSize: 14, fontWeight: FontWeight.w600)),
                if (item.variantName != null)
                  Text(item.variantName!, style: TextStyle(fontFamily: AppFonts.family, color: muted, fontSize: 12, fontWeight: FontWeight.w400)),
                const SizedBox(height: 6),
                Text(Fmt.money(item.unitPrice), style: const TextStyle(fontFamily: AppFonts.family, fontSize: 14, fontWeight: FontWeight.w700, color: AppColors.primary)),
              ],
            ),
          ),
          if (editing)
            IconButton(onPressed: () => change(0), icon: const Icon(IconlyLight.delete, color: AppColors.error))
          else
            Column(
              children: [
                _QtyButton(icon: Icons.add, onTap: () => change(item.quantity + 1)),
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 4),
                  child: Text('${item.quantity}', style: const TextStyle(fontFamily: AppFonts.family, fontSize: 14, fontWeight: FontWeight.w600)),
                ),
                _QtyButton(icon: Icons.remove, onTap: () => change(item.quantity - 1)),
              ],
            ),
        ],
      ),
    );
  }
}

class _QtyButton extends StatelessWidget {
  const _QtyButton({required this.icon, required this.onTap});
  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.primary,
      borderRadius: BorderRadius.circular(8),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(8),
        child: SizedBox(width: 28, height: 28, child: Icon(icon, size: 16, color: AppColors.white)),
      ),
    );
  }
}

class _Summary extends StatelessWidget {
  const _Summary({required this.cart, required this.selected});
  final Cart cart;
  final Set<int> selected;

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    final chosen = cart.items.where((item) => selected.contains(item.id)).toList();
    final subtotal = chosen.fold<double>(0, (sum, item) => sum + item.lineTotal);
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surface,
        borderRadius: BorderRadius.circular(20),
        boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.05), blurRadius: 16, offset: const Offset(0, -2))],
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Order Summary', style: TextStyle(fontFamily: AppFonts.family, fontSize: 16, fontWeight: FontWeight.w600)),
          const SizedBox(height: 10),
          _row(context, 'Sub Total', Fmt.money(subtotal)),
          _row(context, 'Delivery fee', 'At checkout', muted: true),
          const SizedBox(height: 8),
          _row(context, 'Total', Fmt.money(subtotal), bold: true),
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            height: 52,
            child: FilledButton(
              style: FilledButton.styleFrom(
                backgroundColor: AppColors.primary,
                foregroundColor: AppColors.white,
                disabledBackgroundColor: AppColors.primary.withValues(alpha: 0.35),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
              ),
              onPressed: chosen.isEmpty ? null : () => 
              UI.push(
                    context,
                    CheckoutScreen(lines: [for (final item in chosen) (productId: item.productId, variantId: item.variantId)]),
                  ),
              child: const Text('CHECKOUT', style: TextStyle(fontFamily: AppFonts.family, fontSize: 15, fontWeight: FontWeight.w600, color: AppColors.white, letterSpacing: 0.6)),
            ),
          ),
          const SizedBox(height: 2),
          Text('Delivery fee is added from your address.', style: TextStyle(fontFamily: AppFonts.family, fontSize: 11, fontWeight: FontWeight.w400, color: muted)),
        ],
      ),
    );
  }

  Widget _row(BuildContext context, String label, String value, {bool bold = false, Color? color, bool muted = false}) {
    final tone = color ?? (muted ? Theme.of(context).colorScheme.onSurfaceVariant : null);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        children: [
          Text(label, style: TextStyle(fontFamily: AppFonts.family, fontWeight: bold ? FontWeight.w700 : FontWeight.w400, fontSize: bold ? 16 : 14, color: muted ? tone : null)),
          const Spacer(),
          Text(value, style: TextStyle(fontFamily: AppFonts.family, fontWeight: bold ? FontWeight.w700 : FontWeight.w600, fontSize: bold ? 18 : 14, color: tone ?? (bold ? AppColors.primary : null))),
        ],
      ),
    );
  }
}
