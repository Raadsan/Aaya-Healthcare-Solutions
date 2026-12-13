import 'package:flutter/material.dart';
import 'package:iconly/iconly.dart';
import 'package:provider/provider.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:ecommerce/core/utils/formatters.dart';
import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/shared/widgets/common.dart';
import 'package:ecommerce/shared/widgets/shimmers.dart';
import 'package:ecommerce/features/checkout/presentation/screens/address_screens.dart';
import 'package:ecommerce/features/orders/presentation/screens/order_detail_screen.dart';
import 'package:ecommerce/features/auth/presentation/view_models/auth_provider.dart';
import 'package:ecommerce/features/checkout/data/models/address.dart';
import 'package:ecommerce/features/checkout/data/models/delivery_quote.dart';
import 'package:ecommerce/features/checkout/data/models/payment_provider.dart';
import 'package:ecommerce/features/cart/presentation/view_models/cart_provider.dart';
import 'package:ecommerce/features/orders/data/models/order.dart';
import 'package:ecommerce/core/di/app_graph.dart';

class CheckoutScreen extends StatefulWidget {
  const CheckoutScreen({super.key, this.lines = const []});

  /// Products to check out. Empty means the whole cart.
  final List<({int productId, int? variantId})> lines;

  @override
  State<CheckoutScreen> createState() => _CheckoutScreenState();
}

class _CheckoutScreenState extends State<CheckoutScreen> {
  List<Address> _addresses = [];
  Address? _selected;
  DeliveryQuote? _quote;
  String? _quoteError;
  List<PaymentProvider> _providers = [];
  bool _loading = true;
  bool _placing = false;
  int _step = 0;
  String _method = 'home';
  int? _zoneId;
  String _payment = '';
  Order? _order;
  final _note = TextEditingController();
  final _code = TextEditingController();

  @override
  void initState() {
    super.initState();
    _note.addListener(_onNote);
    _loadAddresses();
    _loadProviders();
  }

  @override
  void dispose() {
    _note.removeListener(_onNote);
    _note.dispose();
    _code.dispose();
    super.dispose();
  }

  void _onNote() {
    if (mounted && _method == 'contact') setState(() {});
  }

  Future<void> _loadProviders() async {
    try {
      final list = await context.graph.payments.providers();
      if (!mounted) return;
      setState(() {
        _providers = list;
        if (_payment.isEmpty && list.isNotEmpty) _payment = list.first.code.toLowerCase();
      });
    } catch (e) {
      if (mounted) UI.toast(context, e.toString(), error: true);
    }
  }

  Future<void> _loadAddresses({int? select}) async {
    setState(() => _loading = true);
    try {
      final list = await context.graph.addresses.list(force: true);
      if (!mounted) return;
      final chosen = list.where((a) => a.id == (select ?? _selected?.id)).firstOrNull ??
          list.where((a) => a.isDefault).firstOrNull ??
          list.firstOrNull;
      setState(() {
        _addresses = list;
        _selected = chosen;
      });
      await _loadQuote();
    } catch (e) {
      if (mounted) UI.toast(context, e.toString(), error: true);
    }
    if (mounted) setState(() => _loading = false);
  }

  Future<void> _loadQuote() async {
    try {
      final quote = await context.graph.deliveryOptions.quote();
      if (!mounted) return;
      setState(() {
        _quote = quote;
        _quoteError = null;
        if (_method == 'home' && quote.zones.isEmpty) {
          _method = quote.pickupEnabled ? 'pickup' : 'contact';
        }
        if (_zoneId != null && quote.zones.every((zone) => zone.id != _zoneId)) _zoneId = null;
      });
    } catch (e) {
      if (mounted) setState(() => _quoteError = e.toString());
    }
  }

  Future<void> _addAddress() async {
    final created = await UI.push<Address>(context, const AddressFormScreen());
    if (created != null) _loadAddresses(select: created.id);
  }

  double get _deliveryFee {
    final quote = _quote;
    if (quote == null) return 0;
    if (_method == 'home') {
      final zone = quote.zones.where((item) => item.id == _zoneId).firstOrNull;
      return zone?.price ?? 0;
    }
    if (_method == 'pickup') return quote.pickupPrice;
    return 0;
  }

  bool get _canContinue {
    if (_selected == null || _quote == null) return false;
    if (_method == 'home') return _zoneId != null;
    if (_method == 'pickup') return _quote!.pickupEnabled;
    return _note.text.trim().isNotEmpty;
  }

  Future<void> _place() async {
    if (_selected == null) {
      UI.toast(context, 'Add a delivery address first', error: true);
      return;
    }
    setState(() => _placing = true);
    try {
      await context.read<CartProvider>().ensureSynced();
      if (!mounted) return;
      final current = context.read<CartProvider>().cart.items;
      final chosen = widget.lines.isEmpty
          ? current
          : current.where((item) => widget.lines.any((line) => line.productId == item.productId && line.variantId == item.variantId)).toList();
      if (chosen.isEmpty) {
        UI.toast(context, 'Choose at least one product', error: true);
        return;
      }
      final order = await context.graph.orders.place(
        addressId: _selected!.id,
        note: _note.text.trim(),
        discountCode: _code.text.trim(),
        deliveryMethod: _method,
        paymentMethod: _payment,
        zoneId: _method == 'home' ? _zoneId : null,
        itemIds: chosen.map((item) => item.id).toList(),
      );
      if (!mounted) return;
      if (widget.lines.isEmpty || chosen.length == current.length) {
        context.read<CartProvider>().reset();
      } else {
        await context.read<CartProvider>().load(force: true);
      }
      setState(() {
        _order = order;
        _step = 2;
      });
    } catch (e) {
      if (mounted) UI.toast(context, e.toString(), error: true);
    }
    if (mounted) setState(() => _placing = false);
  }

  @override
  Widget build(BuildContext context) {
    final cart = context.watch<CartProvider>().cart;
    final lines = widget.lines.isEmpty
        ? cart.items
        : cart.items.where((item) => widget.lines.any((line) => line.productId == item.productId && line.variantId == item.variantId)).toList();
    final subtotal = lines.fold<double>(0, (sum, item) => sum + item.lineTotal);
    final pad = Responsive.horizontalPadding(context);
    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          onPressed: () {
            if (_step == 1) {
              setState(() => _step = 0);
            } else {
              Navigator.of(context).maybePop();
            }
          },
          icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 18, color: AppColors.primary),
        ),
        title: Text(
          _step == 2 ? 'Thank you' : 'Checkout',
          style: const TextStyle(fontFamily: AppFonts.family, fontSize: 18, fontWeight: FontWeight.w600, color: AppColors.primary),
        ),
      ),
      body: _step == 2 && _order != null
          ? _Receipt(order: _order!)
          : _loading
              ? const ListShimmer(count: 4, leadingSize: 0, itemHeight: 72)
              : MaxWidth(
                  maxWidth: 720,
                  child: ListView(
                    padding: EdgeInsets.fromLTRB(pad, 8, pad, 24),
                    children: [
                      if (_step < 2) _Steps(step: _step),
                      const SizedBox(height: 16),
                      if (_step == 0) _shipping(subtotal) else _paymentStep(subtotal),
                    ],
                  ),
                ),
    );
  }

  Widget _shipping(double subtotal) {
    final address = _selected;
    final quote = _quote;
    final user = context.read<AuthProvider>().user;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        const _SectionTitle('Delivery Information'),
        const SizedBox(height: 8),
        if (address == null)
          SurfaceCard(
            onTap: _addAddress,
            child: const Row(
              children: [
                Icon(IconlyLight.location, color: AppColors.primary),
                SizedBox(width: 12),
                Expanded(child: Text('Add an address to continue', style: TextStyle(fontFamily: AppFonts.family, fontSize: 14, fontWeight: FontWeight.w500))),
              ],
            ),
          )
        else
          _InfoCard(
            lines: [
              (IconlyLight.profile, 'Full Name', address.name.trim().isNotEmpty ? address.name : (user?.fullName ?? '')),
              (IconlyLight.call, 'Phone Number', address.phone.trim().isNotEmpty ? address.phone : (user?.phone ?? '')),
              (IconlyLight.location, 'Delivery Address', address.fullAddress),
            ],
            onChange: _addresses.length > 1
                ? () async {
                    final picked = await showModalBottomSheet<int>(
                      context: context,
                      showDragHandle: true,
                      builder: (context) => SafeArea(
                        child: ListView(
                          shrinkWrap: true,
                          children: [
                            for (final item in _addresses)
                              ListTile(
                                title: Text(item.name, style: const TextStyle(fontFamily: AppFonts.family, fontSize: 15, fontWeight: FontWeight.w600)),
                                subtitle: Text('${item.fullAddress}\n${item.phone}', style: const TextStyle(fontFamily: AppFonts.family, fontSize: 12, fontWeight: FontWeight.w400)),
                                trailing: item.id == address.id
                                    ? const Icon(Icons.check, color: AppColors.primary)
                                    : (item.isDefault
                                        ? const Text('Default', style: TextStyle(fontFamily: AppFonts.family, fontSize: 12, fontWeight: FontWeight.w600, color: AppColors.primary))
                                        : null),
                                onTap: () => Navigator.pop(context, item.id),
                              ),
                          ],
                        ),
                      ),
                    );
                    if (picked == null || !mounted) return;
                    setState(() => _selected = _addresses.firstWhere((item) => item.id == picked));
                    await _loadQuote();
                  }
                : null,
            onAdd: _addAddress,
          ),
        const SizedBox(height: 12),
        TextField(
          controller: _note,
          maxLines: 2,
          decoration: InputDecoration(
            labelText: 'Order Notes',
            hintText: _method == 'contact' ? 'Required. Tell us where you are' : 'Optional note for the rider',
          ),
        ),
        const SizedBox(height: 22),
        const _SectionTitle('Delivery Method'),
        const SizedBox(height: 8),
        if (_quoteError != null)
          Text(_quoteError!, style: const TextStyle(fontFamily: AppFonts.family, fontSize: 13, fontWeight: FontWeight.w400, color: AppColors.error))
        else if (quote == null)
          const Text('Loading delivery options...', style: TextStyle(fontFamily: AppFonts.family, fontSize: 13, fontWeight: FontWeight.w400))
        else ...[
          if (quote.hasHome)
            _MethodTile(
              selected: _method == 'home',
              icon: IconlyLight.location,
              title: 'Home Delivery',
              subtitle: 'Choose the district you want delivered to',
              price: _zoneId == null ? '' : Fmt.money(_deliveryFee),
              onTap: () => setState(() => _method = 'home'),
            ),
          if (_method == 'home' && quote.hasHome) ...[
            const SizedBox(height: 4),
            const Text('District', style: TextStyle(fontFamily: AppFonts.family, fontSize: 13, fontWeight: FontWeight.w600)),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final zone in quote.zones)
                  ChoiceChip(
                    label: Text('${zone.name}  ${Fmt.money(zone.price)}', style: const TextStyle(fontFamily: AppFonts.family, fontSize: 12, fontWeight: FontWeight.w500)),
                    selected: _zoneId == zone.id,
                    showCheckmark: false,
                    selectedColor: AppColors.primary,
                    labelStyle: TextStyle(fontFamily: AppFonts.family, fontSize: 12, fontWeight: FontWeight.w500, color: _zoneId == zone.id ? AppColors.white : null),
                    onSelected: (_) => setState(() => _zoneId = zone.id),
                  ),
              ],
            ),
            const SizedBox(height: 12),
          ],
          if (quote.pickupEnabled)
            _MethodTile(
              selected: _method == 'pickup',
              icon: IconlyLight.bag,
              title: 'Store Pickup',
              subtitle: 'Collect from the store. No district needed.',
              price: quote.pickupFree ? 'Free' : Fmt.money(quote.pickupPrice),
              onTap: () => setState(() => _method = 'pickup'),
            ),
          _MethodTile(
            selected: _method == 'contact',
            icon: IconlyLight.call,
            title: quote.outsideTitle,
            subtitle: quote.outsideMessage,
            price: '',
            onTap: () => setState(() => _method = 'contact'),
          ),
        ],
        const SizedBox(height: 22),
        _PrimaryBar(
          label: 'Continue to Payment',
          enabled: _canContinue,
          onPressed: () => setState(() => _step = 1),
        ),
        const SizedBox(height: 8),
        Text('Subtotal ${Fmt.money(subtotal)}', style: TextStyle(fontFamily: AppFonts.family, fontSize: 12, fontWeight: FontWeight.w400, color: Theme.of(context).colorScheme.onSurfaceVariant)),
      ],
    );
  }

  Widget _paymentStep(double subtotal) {
    final fee = _deliveryFee;
    final total = subtotal + fee;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        const _SectionTitle('Payment Method'),
        const SizedBox(height: 8),
        if (_providers.isEmpty)
          const Text('No payment method is available yet.', style: TextStyle(fontFamily: AppFonts.family, fontSize: 13, fontWeight: FontWeight.w400))
        else
          for (final item in _providers)
            _MethodTile(
              selected: _payment == item.code.toLowerCase(),
              icon: IconlyLight.wallet,
              title: item.shortName,
              subtitle: item.name,
              price: '',
              onTap: () => setState(() => _payment = item.code.toLowerCase()),
            ),
        const SizedBox(height: 8),
        TextField(
          controller: _code,
          textCapitalization: TextCapitalization.characters,
          decoration: const InputDecoration(labelText: 'Discount code', hintText: 'Optional'),
        ),
        const SizedBox(height: 22),
        const _SectionTitle('Order Summary'),
        const SizedBox(height: 8),
        _SummaryLine('Subtotal', Fmt.money(subtotal)),
        _SummaryLine('Delivery Fee', _method == 'pickup' && fee == 0 ? 'Free' : Fmt.money(fee)),
        const Divider(height: 22),
        _SummaryLine('Total', Fmt.money(total), bold: true),
        const SizedBox(height: 18),
        _PrimaryBar(label: _placing ? 'Placing order...' : 'Review Order', enabled: !_placing && _payment.isNotEmpty, onPressed: _place),
      ],
    );
  }
}

class _Steps extends StatelessWidget {
  const _Steps({required this.step});
  final int step;

  @override
  Widget build(BuildContext context) {
    const labels = ['Shipping', 'Payment', 'Review'];
    return Row(
      children: [
        for (var i = 0; i < labels.length; i++) ...[
          if (i > 0) Expanded(child: Container(height: 2, color: i <= step ? AppColors.primary : const Color(0xFFE7E2DA))),
          Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(i == 0 ? IconlyBold.location : i == 1 ? IconlyBold.wallet : IconlyBold.tick_square, size: 18, color: i <= step ? AppColors.primary : const Color(0xFFC4C0B8)),
              const SizedBox(height: 4),
              Text(labels[i], style: TextStyle(fontFamily: AppFonts.family, fontSize: 11, fontWeight: i == step ? FontWeight.w600 : FontWeight.w400, color: i <= step ? AppColors.primary : const Color(0xFFC4C0B8))),
            ],
          ),
        ],
      ],
    );
  }
}

class _SectionTitle extends StatelessWidget {
  const _SectionTitle(this.text);
  final String text;
  @override
  Widget build(BuildContext context) {
    return Text(text, style: const TextStyle(fontFamily: AppFonts.family, fontSize: 16, fontWeight: FontWeight.w600));
  }
}

class _InfoCard extends StatelessWidget {
  const _InfoCard({required this.lines, this.onChange, required this.onAdd});
  final List<(IconData, String, String)> lines;
  final VoidCallback? onChange;
  final VoidCallback onAdd;

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Theme.of(context).dividerColor),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (final line in lines)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Row(
                children: [
                  Icon(line.$1, size: 18, color: AppColors.primary),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(line.$2, style: TextStyle(fontFamily: AppFonts.family, fontSize: 11, fontWeight: FontWeight.w400, color: muted)),
                        Text(line.$3, style: const TextStyle(fontFamily: AppFonts.family, fontSize: 14, fontWeight: FontWeight.w500)),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          Row(
            children: [
              if (onChange != null)
                TextButton(onPressed: onChange, child: const Text('Choose another', style: TextStyle(fontFamily: AppFonts.family, fontSize: 13, fontWeight: FontWeight.w600, color: AppColors.primary))),
              TextButton(onPressed: onAdd, child: const Text('Add address', style: TextStyle(fontFamily: AppFonts.family, fontSize: 13, fontWeight: FontWeight.w600, color: AppColors.primary))),
            ],
          ),
        ],
      ),
    );
  }
}

class _MethodTile extends StatelessWidget {
  const _MethodTile({required this.selected, required this.icon, required this.title, required this.subtitle, required this.price, required this.onTap});
  final bool selected;
  final IconData icon;
  final String title;
  final String subtitle;
  final String price;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Material(
        color: Theme.of(context).colorScheme.surface,
        borderRadius: BorderRadius.circular(16),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(16),
          child: Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: selected ? AppColors.primary : Theme.of(context).dividerColor, width: selected ? 1.6 : 1),
            ),
            child: Row(
              children: [
                CircleAvatar(backgroundColor: AppColors.primaryLight, child: Icon(icon, color: AppColors.primary, size: 18)),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(title, style: const TextStyle(fontFamily: AppFonts.family, fontSize: 14, fontWeight: FontWeight.w600)),
                      Text(subtitle, style: TextStyle(fontFamily: AppFonts.family, fontSize: 12, fontWeight: FontWeight.w400, color: Theme.of(context).colorScheme.onSurfaceVariant)),
                    ],
                  ),
                ),
                if (price.isNotEmpty)
                  Text(price, style: const TextStyle(fontFamily: AppFonts.family, fontSize: 14, fontWeight: FontWeight.w700, color: AppColors.primary)),
                const SizedBox(width: 8),
                Icon(selected ? Icons.radio_button_checked : Icons.radio_button_off, color: selected ? AppColors.primary : const Color(0xFFC4C0B8), size: 20),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _SummaryLine extends StatelessWidget {
  const _SummaryLine(this.label, this.value, {this.bold = false});
  final String label;
  final String value;
  final bool bold;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          Text(label, style: TextStyle(fontFamily: AppFonts.family, fontSize: bold ? 16 : 14, fontWeight: bold ? FontWeight.w700 : FontWeight.w400)),
          const Spacer(),
          Text(value, style: TextStyle(fontFamily: AppFonts.family, fontSize: bold ? 18 : 14, fontWeight: FontWeight.w700, color: bold ? AppColors.primary : null)),
        ],
      ),
    );
  }
}

class _PrimaryBar extends StatelessWidget {
  const _PrimaryBar({required this.label, required this.onPressed, this.enabled = true});
  final String label;
  final VoidCallback onPressed;
  final bool enabled;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: double.infinity,
      height: 52,
      child: FilledButton(
        style: FilledButton.styleFrom(
          backgroundColor: AppColors.primary,
          foregroundColor: AppColors.white,
          disabledBackgroundColor: AppColors.primary.withValues(alpha: 0.4),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
        ),
        onPressed: enabled ? onPressed : null,
        child: Text(label, style: const TextStyle(fontFamily: AppFonts.family, fontSize: 15, fontWeight: FontWeight.w600, color: AppColors.white)),
      ),
    );
  }
}

class _Receipt extends StatelessWidget {
  const _Receipt({required this.order});
  final Order order;

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    final method = switch (order.paymentMethod) {
      'card' => 'Debit / Credit Card',
      'waafi' || 'evc' || 'somtel' => 'Mobile Payment',
      _ => 'Pay on Delivery',
    };
    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 12, 24, 32),
      children: [
        const Icon(Icons.celebration_rounded, size: 54, color: AppColors.secondary),
        const SizedBox(height: 8),
        const Text('Thank you!', textAlign: TextAlign.center, style: TextStyle(fontFamily: AppFonts.family, fontSize: 28, fontWeight: FontWeight.w600)),
        Text('Your order has been placed.', textAlign: TextAlign.center, style: TextStyle(fontFamily: AppFonts.family, fontSize: 14, fontWeight: FontWeight.w400, color: muted)),
        const SizedBox(height: 20),
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: Theme.of(context).colorScheme.surface,
            borderRadius: BorderRadius.circular(22),
            boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.06), blurRadius: 18, offset: const Offset(0, 8))],
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                children: [
                  Expanded(child: _ticket('ORDER', order.orderNumber)),
                  _ticket('Amount', Fmt.money(order.total), alignEnd: true),
                ],
              ),
              const SizedBox(height: 14),
              Row(children: [Expanded(child: _ticket('Date & time', Fmt.dateTime(order.createdAt)))]),
              const SizedBox(height: 14),
              Row(
                children: [
                  const Icon(IconlyBold.wallet, color: AppColors.primary, size: 22),
                  const SizedBox(width: 10),
                  Expanded(child: _ticket('Payment', method)),
                ],
              ),
              const SizedBox(height: 16),
              Container(height: 54, alignment: Alignment.center, child: _Barcode(seed: order.orderNumber)),
            ],
          ),
        ),
        const SizedBox(height: 20),
        _PrimaryBar(
          label: 'View order',
          onPressed: () => UI.push(context, OrderDetailScreen(orderId: order.id, justPlaced: true)),
        ),
        const SizedBox(height: 8),
        TextButton(
          onPressed: () => Navigator.of(context).popUntil((route) => route.isFirst),
          child: const Text('Back home', style: TextStyle(fontFamily: AppFonts.family, fontSize: 14, fontWeight: FontWeight.w600, color: AppColors.primary)),
        ),
      ],
    );
  }

  Widget _ticket(String label, String value, {bool alignEnd = false}) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: alignEnd ? CrossAxisAlignment.end : CrossAxisAlignment.start,
      children: [
        Text(label, style: const TextStyle(fontFamily: AppFonts.family, fontSize: 11, fontWeight: FontWeight.w400, color: Color(0xFF8A847C))),
        const SizedBox(height: 2),
        Text(value, style: const TextStyle(fontFamily: AppFonts.family, fontSize: 14, fontWeight: FontWeight.w600)),
      ],
    );
  }
}

class _Barcode extends StatelessWidget {
  const _Barcode({required this.seed});
  final String seed;

  @override
  Widget build(BuildContext context) {
    return CustomPaint(painter: _BarcodePainter(seed), size: const Size(double.infinity, 48));
  }
}

class _BarcodePainter extends CustomPainter {
  _BarcodePainter(this.seed);
  final String seed;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()..color = const Color(0xFF1A1A1A);
    var x = 0.0;
    final codes = seed.codeUnits;
    for (var i = 0; i < 42; i++) {
      final width = 1.0 + ((codes.isEmpty ? i : codes[i % codes.length]) + i) % 3;
      if (i.isEven) canvas.drawRect(Rect.fromLTWH(x, 0, width, size.height), paint);
      x += width + 1.4;
      if (x > size.width) break;
    }
  }

  @override
  bool shouldRepaint(covariant _BarcodePainter oldDelegate) => oldDelegate.seed != seed;
}
