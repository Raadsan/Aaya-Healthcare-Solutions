import 'package:flutter/material.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:iconly/iconly.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/utils/formatters.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/shared/widgets/common.dart';
import 'package:ecommerce/shared/widgets/shimmers.dart';
import 'package:ecommerce/features/orders/data/models/order.dart';
import 'package:ecommerce/features/checkout/data/models/payment_provider.dart';
import 'package:ecommerce/core/di/app_graph.dart';

/// Pay an order with mobile money (Waafi / EVC / Somtel).
/// Returns true if the payment went through.
Future<bool?> showPaymentSheet(BuildContext context, {required Order order, bool fromCheckout = false}) {
  return showModalBottomSheet<bool>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    isDismissible: true,
    constraints: const BoxConstraints(maxWidth: 560),
    builder: (_) => _PaymentSheet(order: order, fromCheckout: fromCheckout),
  );
}

class _PaymentSheet extends StatefulWidget {
  const _PaymentSheet({required this.order, required this.fromCheckout});
  final Order order;
  final bool fromCheckout;

  @override
  State<_PaymentSheet> createState() => _PaymentSheetState();
}

class _PaymentSheetState extends State<_PaymentSheet> {
  final _form = GlobalKey<FormState>();
  final _phone = TextEditingController(text: '252');
  List<PaymentProvider> _providers = [];
  String? _provider;
  bool _loading = true;
  bool _paying = false;

  @override
  void initState() {
    super.initState();
    context.graph.payments.providers().then((list) {
      if (!mounted) return;
      setState(() {
        _providers = list;
        _provider = list.firstOrNull?.code;
        _loading = false;
      });
    }).catchError((Object e) {
      if (mounted) setState(() => _loading = false);
    });
  }

  @override
  void dispose() {
    _phone.dispose();
    super.dispose();
  }

  Future<void> _pay() async {
    if (!_form.currentState!.validate() || _provider == null) return;
    setState(() => _paying = true);
    try {
      final message = await context.graph.payments.pay(
        orderId: widget.order.id,
        provider: _provider!,
        phone: _phone.text.replaceAll(RegExp(r'[^0-9]'), ''),
      );
      if (!mounted) return;
      UI.toast(context, message.isEmpty ? 'Payment successful' : message);
      Navigator.pop(context, true);
    } catch (e) {
      if (mounted) UI.toast(context, e.toString(), error: true);
    }
    if (mounted) setState(() => _paying = false);
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.fromLTRB(20, 12, 20, MediaQuery.viewInsetsOf(context).bottom + 20),
      child: Form(
        key: _form,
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
              if (widget.fromCheckout) ...[
                const Icon(Icons.check_circle_rounded, color: AppColors.success, size: 56),
                const SizedBox(height: 8),
                Text('Order ${widget.order.orderNumber} placed!',
                    textAlign: TextAlign.center,
                    style: const TextStyle(fontFamily: AppFonts.family, fontSize: 16, fontWeight: AppFonts.title)),
                const SizedBox(height: 4),
                Text('Pay now with mobile money, or pay cash on delivery.',
                    textAlign: TextAlign.center, style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, color: Theme.of(context).colorScheme.onSurfaceVariant)),
              ] else
                Text('Pay order', textAlign: TextAlign.center, style: const TextStyle(fontFamily: AppFonts.family, fontSize: 22, fontWeight: AppFonts.title)),
              const SizedBox(height: 16),
              SurfaceCard(
                child: Row(
                  children: [
                    const Text('Amount to pay'),
                    const Spacer(),
                    Text(Fmt.money(widget.order.total), style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontWeight: FontWeight.w700, fontSize: 18, color: AppColors.primary)),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              if (_loading)
                const AppShimmer(child: ShimmerBox(height: 110))
              else if (_providers.isEmpty)
                const Text('Mobile payment is not available right now.')
              else
                RadioGroup<String>(
                  groupValue: _provider,
                  onChanged: (v) => setState(() => _provider = v),
                  child: Column(
                    children: [
                      for (final p in _providers)
                        RadioListTile<String>(
                          value: p.code,
                          contentPadding: EdgeInsets.zero,
                          title: Text(p.shortName, style: const TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, fontWeight: FontWeight.w600)),
                          subtitle: Text(p.name),
                        ),
                    ],
                  ),
                ),
              const SizedBox(height: 8),
              TextFormField(
                controller: _phone,
                keyboardType: TextInputType.phone,
                decoration: const InputDecoration(
                  labelText: 'Mobile money number',
                  hintText: '25261XXXXXXX',
                  prefixIcon: Icon(IconlyLight.call),
                ),
                validator: (v) {
                  final digits = (v ?? '').replaceAll(RegExp(r'[^0-9]'), '');
                  return digits.length < 9 ? 'Enter the number with country code, e.g. 25261XXXXXXX' : null;
                },
              ),
              const SizedBox(height: 20),
              AppButton(
                label: 'Pay ${Fmt.money(widget.order.total)}',
                loading: _paying,
                loadingLabel: 'Confirm on your phone...',
                onPressed: _providers.isEmpty ? null : _pay,
              ),
              const SizedBox(height: 8),
              TextButton(
                onPressed: _paying ? null : () => Navigator.pop(context, false),
                child: Text(widget.fromCheckout ? 'Pay on delivery' : 'Cancel'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
