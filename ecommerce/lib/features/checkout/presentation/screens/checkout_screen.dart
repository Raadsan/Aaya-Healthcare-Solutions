import 'package:flutter/material.dart';
import 'package:iconly/iconly.dart';
import 'package:provider/provider.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:ecommerce/core/utils/formatters.dart';
import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/features/orders/presentation/screens/order_detail_screen.dart';
import 'package:ecommerce/features/auth/presentation/view_models/auth_provider.dart';
import 'package:ecommerce/features/checkout/data/models/address.dart';
import 'package:ecommerce/features/checkout/presentation/screens/address_screens.dart';
import 'package:ecommerce/features/checkout/data/models/delivery_quote.dart';
import 'package:ecommerce/features/checkout/data/models/payment_provider.dart';
import 'package:ecommerce/features/checkout/presentation/widgets/payment_logo.dart';
import 'package:ecommerce/features/cart/presentation/view_models/cart_provider.dart';
import 'package:ecommerce/features/orders/data/models/order.dart';
import 'package:ecommerce/core/di/app_graph.dart';
import 'package:ecommerce/core/utils/validators.dart';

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
  bool _placing = false;
  int _step = 0;
  String _method = '';
  int? _zoneId;
  String _payment = '';
  Order? _order;
  String? _fieldError;
  final _note = TextEditingController();
  final _addrName = TextEditingController();
  final _addrPhone = TextEditingController();
  final _district = TextEditingController();
  final _street = TextEditingController();
  final _payerPhone = TextEditingController();

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      _hydrate();
      _bootstrap();
    });
  }

  void _hydrate() {
    final graph = context.graph;
    final quote = graph.deliveryOptions.peek();
    final addresses = graph.addresses.peek();
    final providers = graph.payments.peek();
    if (quote != null) _quote = quote;
    if (addresses != null && addresses.isNotEmpty) {
      _addresses = addresses;
      _selected = addresses.where((a) => a.isDefault).firstOrNull ?? addresses.firstOrNull;
    }
    if (providers != null && providers.isNotEmpty) _providers = providers;
    _applyAddress(_selected, overwrite: false);
    setState(() {});
  }

  Future<void> _bootstrap() async {
    await Future.wait([
      _loadQuote(),
      _loadAddresses(),
      _loadProviders(),
    ]);
  }

  @override
  void dispose() {
    _note.dispose();
    _addrName.dispose();
    _addrPhone.dispose();
    _district.dispose();
    _street.dispose();
    _payerPhone.dispose();
    super.dispose();
  }

  Future<void> _loadProviders() async {
    try {
      final list = await context.graph.payments.providers();
      if (!mounted) return;
      setState(() => _providers = list);
    } catch (e) {
      if (mounted) UI.toast(context, e.toString(), error: true);
    }
  }

  Future<void> _loadAddresses({int? select}) async {
    try {
      final list = await context.graph.addresses.list(force: select != null);
      if (!mounted) return;
      final chosen = list.where((a) => a.id == (select ?? _selected?.id)).firstOrNull ??
          list.where((a) => a.isDefault).firstOrNull ??
          list.firstOrNull;
      setState(() {
        _addresses = list;
        _selected = chosen;
        _applyAddress(chosen, overwrite: false);
      });
    } catch (e) {
      if (mounted) UI.toast(context, e.toString(), error: true);
    }
  }

  Future<void> _loadQuote() async {
    try {
      final quote = await context.graph.deliveryOptions.quote();
      if (!mounted) return;
      setState(() {
        _quote = quote;
        _quoteError = null;
        if (_method == 'home' && quote.zones.isEmpty) _method = '';
        if (_zoneId != null && quote.zones.every((zone) => zone.id != _zoneId)) _zoneId = null;
      });
    } catch (e) {
      if (mounted) setState(() => _quoteError = e.toString());
    }
  }

  double get _deliveryFee {
    final quote = _quote;
    if (quote == null) return 0;
    if (_method == 'home') return quote.homePrice;
    if (_method == 'pickup') return quote.pickupPrice;
    return 0;
  }

  DeliveryZoneOption? get _zone => _quote?.zones.where((item) => item.id == _zoneId).firstOrNull;

  void _applyAddress(Address? address, {required bool overwrite}) {
    final user = context.read<AuthProvider>().user;
    if (overwrite || _addrName.text.trim().isEmpty) {
      _addrName.text = address?.name ?? user?.fullName ?? '';
    }
    if (overwrite || _addrPhone.text.trim().isEmpty) {
      _addrPhone.text = address?.phone ?? user?.phone ?? '';
    }
    if (overwrite || _street.text.trim().isEmpty) {
      _street.text = address?.street ?? '';
    }
    if (overwrite || _district.text.trim().isEmpty) {
      _district.text = address?.district.isNotEmpty == true ? address!.district : (address?.city ?? '');
    }
  }

  void _selectHome() {
    setState(() {
      _method = 'home';
      _fieldError = null;
      _applyAddress(_selected, overwrite: false);
    });
    _pickDistrict();
  }

  Future<void> _addAddress() async {
    final saved = await UI.push<Address>(context, const AddressFormScreen());
    if (saved == null || !mounted) return;
    await _loadAddresses(select: saved.id);
    setState(() => _applyAddress(saved, overwrite: true));
  }

  Future<void> _pickDistrict() async {
    final quote = _quote;
    if (quote == null || !quote.hasHome) return;
    final picked = await showModalBottomSheet<int>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (context) => SafeArea(
        child: ListView(
          shrinkWrap: true,
          children: [
            const Padding(
              padding: EdgeInsets.fromLTRB(20, 8, 20, 4),
              child: Text('Choose district', style: TextStyle(fontFamily: AppFonts.family, fontSize: 16, fontWeight: FontWeight.w600)),
            ),
            const Padding(
              padding: EdgeInsets.fromLTRB(20, 0, 20, 8),
              child: Text('Select one registered district', style: TextStyle(fontFamily: AppFonts.family, fontSize: 13, fontWeight: FontWeight.w400, color: Color(0xFF8A847C))),
            ),
            for (final zone in quote.zones)
              ListTile(
                title: Text(zone.name, style: const TextStyle(fontFamily: AppFonts.family, fontSize: 15, fontWeight: FontWeight.w500)),
                trailing: _zoneId == zone.id ? const Icon(Icons.check_circle, color: AppColors.primary) : const Icon(Icons.circle_outlined, color: Color(0xFFC4C0B8)),
                onTap: () => Navigator.pop(context, zone.id),
              ),
          ],
        ),
      ),
    );
    if (picked == null || !mounted) return;
    final name = quote.zones.where((zone) => zone.id == picked).firstOrNull?.name ?? '';
    setState(() {
      _method = 'home';
      _zoneId = picked;
      _district.text = name;
      _fieldError = null;
    });
  }

  bool get _needsAddress => _method == 'home' || _method == 'contact';

  void _tryContinue() {
    if (_method.isEmpty) {
      setState(() => _fieldError = 'Please choose a delivery method');
      UI.toast(context, 'Please choose a delivery method', error: true);
      return;
    }
    if (_method == 'home' && _zoneId == null) {
      setState(() => _fieldError = 'Please choose a district');
      _pickDistrict();
      return;
    }
    if (_needsAddress && Validators.fullName(_addrName.text) != null) {
      setState(() => _fieldError = 'Please enter your full name');
      UI.toast(context, 'Please enter your full name', error: true);
      return;
    }
    if (_needsAddress && Validators.phone(_addrPhone.text) != null) {
      setState(() => _fieldError = 'Please enter your phone');
      UI.toast(context, 'Please enter your phone', error: true);
      return;
    }
    if (_method == 'contact' && _district.text.trim().length < 2) {
      setState(() => _fieldError = 'Please enter your district');
      UI.toast(context, 'Please enter your district', error: true);
      return;
    }
    if (_needsAddress && _street.text.trim().length < 2) {
      setState(() => _fieldError = 'Please enter your street / landmark');
      UI.toast(context, 'Please enter your street / landmark', error: true);
      return;
    }
    if (_method == 'pickup' && !(_quote?.pickupEnabled ?? false)) {
      setState(() => _fieldError = 'Store pickup is not available');
      return;
    }
    setState(() {
      _fieldError = null;
      _step = 1;
    });
  }

  Future<void> _place() async {
    final matched = providerForPhone(_providers, _payerPhone.text);
    final digits = _payerPhone.text.replaceAll(RegExp(r'[^0-9]'), '');
    if (matched == null || digits.length < 9) {
      setState(() => _fieldError = 'Please enter the number you will send the money from');
      UI.toast(context, 'Please enter the number you will send the money from', error: true);
      return;
    }
    setState(() {
      _placing = true;
      _payment = matched.code.toLowerCase();
      _fieldError = null;
    });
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
      var addressId = _selected?.id;
      if (_needsAddress) {
        final user = context.read<AuthProvider>().user;
        final district = _method == 'home' ? (_zone?.name ?? _district.text.trim()) : _district.text.trim();
        final saved = await context.graph.addresses.save(
          id: _selected?.id,
          name: _addrName.text.trim().isEmpty ? (user?.fullName ?? 'Customer') : _addrName.text.trim(),
          city: district,
          district: district,
          street: _street.text.trim(),
          phone: _addrPhone.text.trim().isEmpty ? (user?.phone ?? '') : _addrPhone.text.trim(),
          isDefault: _selected?.isDefault ?? true,
        );
        addressId = saved.id;
      }
      final order = await context.graph.orders.place(
        addressId: _method == 'pickup' ? null : addressId,
        note: _note.text.trim(),
        discountCode: null,
        deliveryMethod: _method,
        paymentMethod: _payment,
        payerPhone: digits.startsWith('252') ? digits : '252$digits',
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
      final text = e.toString().trim().isEmpty ? 'Payment failed' : e.toString();
      if (mounted) {
        setState(() => _fieldError = text);
        UI.toast(context, text, error: true);
      }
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
          : MaxWidth(
                  maxWidth: 720,
                  child: ListView(
                    padding: EdgeInsets.fromLTRB(pad, 8, pad, 24),
                    children: [
                      if (_step < 2) _Steps(step: _step),
                      const SizedBox(height: 16),
                      if (_step == 0) _shipping() else _paymentStep(subtotal),
                    ],
                  ),
                ),
    );
  }

  InputDecoration _boxHint(String hint, {String? error}) {
    const radius = BorderRadius.all(Radius.circular(10));
    const line = Color(0xFFE7E2DA);
    return InputDecoration(
      hintText: hint,
      errorText: error,
      filled: true,
      fillColor: Colors.white,
      contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
      border: OutlineInputBorder(borderRadius: radius, borderSide: const BorderSide(color: line)),
      enabledBorder: OutlineInputBorder(borderRadius: radius, borderSide: const BorderSide(color: line)),
      focusedBorder: const OutlineInputBorder(borderRadius: radius, borderSide: BorderSide(color: AppColors.primary, width: 1.4)),
    );
  }

  Widget _shipping() {
    final quote = _quote;
    final methods = <({String id, IconData icon, String title})>[
      if (quote?.pickupEnabled ?? false) (id: 'pickup', icon: Icons.storefront_rounded, title: quote!.pickupTitle),
      if (quote?.hasHome ?? false) (id: 'home', icon: Icons.home_rounded, title: quote!.homeTitle),
      if (quote?.outsideEnabled ?? false) (id: 'contact', icon: Icons.location_on_rounded, title: quote!.outsideTitle),
    ];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        const _SectionTitle('Delivery Method'),
        const SizedBox(height: 12),
        if (_quoteError != null)
          Text(_quoteError!, style: const TextStyle(fontFamily: AppFonts.family, fontSize: 13, fontWeight: FontWeight.w400, color: AppColors.error))
        else if (quote == null)
          const Text('Loading delivery options...', style: TextStyle(fontFamily: AppFonts.family, fontSize: 13, fontWeight: FontWeight.w400))
        else
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              for (var i = 0; i < methods.length; i++) ...[
                if (i > 0) const SizedBox(width: 10),
                Expanded(
                  child: _MethodCard(
                    selected: _method == methods[i].id,
                    icon: methods[i].icon,
                    title: methods[i].title,
                    onTap: () {
                      if (methods[i].id == 'home') {
                        _selectHome();
                        return;
                      }
                      setState(() {
                        _method = methods[i].id;
                        if (_method != 'home') _zoneId = null;
                        _fieldError = null;
                        if (_method == 'contact') _applyAddress(_selected, overwrite: false);
                      });
                    },
                  ),
                ),
              ],
            ],
          ),
        if (_needsAddress) ...[
          const SizedBox(height: 22),
          Row(
            children: [
              const Expanded(
                child: Text(
                  'Current Address Information',
                  style: TextStyle(fontFamily: AppFonts.family, fontSize: 13, fontWeight: FontWeight.w300, color: Color(0xFFB5B2AC)),
                ),
              ),
              TextButton(
                onPressed: _addAddress,
                style: TextButton.styleFrom(
                  foregroundColor: AppColors.primary,
                  padding: EdgeInsets.zero,
                  minimumSize: Size.zero,
                  tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                ),
                child: const Text(
                  'Add new address',
                  style: TextStyle(fontFamily: AppFonts.family, fontSize: 12, fontWeight: FontWeight.w600, color: AppColors.primary),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          TextField(
            controller: _addrName,
            textCapitalization: TextCapitalization.words,
            decoration: _boxHint('Fullname'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _addrPhone,
            keyboardType: TextInputType.phone,
            decoration: _boxHint('Phone'),
          ),
          const SizedBox(height: 12),
          if (_method == 'home')
            GestureDetector(
              onTap: _pickDistrict,
              child: AbsorbPointer(
                child: TextField(
                  controller: _district,
                  decoration: _boxHint(
                    'District',
                    error: _fieldError != null && _zoneId == null ? _fieldError : null,
                  ),
                ),
              ),
            )
          else
            TextField(
              controller: _district,
              textCapitalization: TextCapitalization.words,
              decoration: _boxHint('District'),
            ),
          const SizedBox(height: 12),
          TextField(
            controller: _street,
            textCapitalization: TextCapitalization.sentences,
            decoration: _boxHint('Street / landmark'),
          ),
        ],
        const SizedBox(height: 16),
        TextField(
          controller: _note,
          maxLines: 4,
          textCapitalization: TextCapitalization.sentences,
          decoration: _boxHint('Write your order notes'),
        ),
        if (_fieldError != null && !_needsAddress) ...[
          const SizedBox(height: 8),
          Text(_fieldError!, style: const TextStyle(fontFamily: AppFonts.family, fontSize: 13, fontWeight: FontWeight.w500, color: AppColors.error)),
        ],
        const SizedBox(height: 22),
        _PrimaryBar(label: 'Continue payment', onPressed: _tryContinue),
      ],
    );
  }

  Widget _paymentStep(double subtotal) {
    final fee = _deliveryFee;
    final total = subtotal + fee;
    final matched = providerForPhone(_providers, _payerPhone.text);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        const _SectionTitle('Payment'),
        const SizedBox(height: 8),
        TextField(
          controller: _payerPhone,
          keyboardType: TextInputType.phone,
          onChanged: (_) => setState(() {}),
          decoration: InputDecoration(
            labelText: 'Enter your phone number',
            hintText: '252XXXXXXX',
            prefixIcon: Padding(
              padding: const EdgeInsets.fromLTRB(10, 8, 6, 8),
              child: PaymentBrandLogo(provider: matched),
            ),
            prefixIconConstraints: const BoxConstraints(minWidth: 72, minHeight: 40),
            errorText: _fieldError,
          ),
        ),
        if (matched != null)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Row(
              children: [
                PaymentBrandLogo(provider: matched, size: 22),
                const SizedBox(width: 8),
                Text(
                  matched.shortName,
                  style: const TextStyle(fontFamily: AppFonts.family, fontSize: 13, fontWeight: FontWeight.w600, color: AppColors.primary),
                ),
              ],
            ),
          ),
        const SizedBox(height: 22),
        const _SectionTitle('Order Summary'),
        const SizedBox(height: 8),
        _SummaryLine('Subtotal', Fmt.money(subtotal)),
        _SummaryLine('Delivery Fee', _method == 'pickup' && fee == 0 ? 'Free' : Fmt.money(fee)),
        const Divider(height: 22),
        _SummaryLine('Total', Fmt.money(total), bold: true),
        const SizedBox(height: 18),
        _PrimaryBar(label: _placing ? 'Confirm on your phone...' : 'Pay ${Fmt.money(total)}', enabled: !_placing, onPressed: _place),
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
    return Text(text, style: const TextStyle(fontFamily: AppFonts.family, fontSize: 14, fontWeight: FontWeight.w500));
  }
}

class _MethodCard extends StatelessWidget {
  const _MethodCard({required this.selected, required this.icon, required this.title, required this.onTap});
  final bool selected;
  final IconData icon;
  final String title;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.primaryLight,
      borderRadius: BorderRadius.circular(10),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(5),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 180),
          height: 100,
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 14),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(5),
            border: Border.all(color: selected ? AppColors.primary : const Color(0xFFE7E2DA), width: selected ? 1.6 : 1),
            boxShadow: [
              BoxShadow(color: Colors.black.withValues(alpha: 0.05), blurRadius: 12, offset: const Offset(0, 4)),
            ],
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 32, color: AppColors.primary),
              const SizedBox(height: 10),
              Text(
                title,
                textAlign: TextAlign.center,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontFamily: AppFonts.family, fontSize: 10, fontWeight: FontWeight.w500, color: AppColors.primary, height: 1.2),
              ),
            ],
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
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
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
      'waafi' || 'evc' || 'somtel' || 'somnet' || 'hormuud' => 'Mobile Payment',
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
