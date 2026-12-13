import 'package:flutter/material.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:iconly/iconly.dart';

import 'package:ecommerce/core/constants/so_messages.dart';
import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/utils/formatters.dart';
import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/shared/widgets/common.dart';
import 'package:ecommerce/shared/widgets/shimmers.dart';
import 'package:ecommerce/features/checkout/presentation/screens/payment_sheet.dart';
import 'package:ecommerce/features/orders/data/models/order.dart';
import 'package:ecommerce/core/di/app_graph.dart';

/// Pops with `true` when the order changed (cancelled, rated, paid).
class OrderDetailScreen extends StatefulWidget {
  const OrderDetailScreen({super.key, required this.orderId, this.justPlaced = false});
  final int orderId;
  final bool justPlaced;

  @override
  State<OrderDetailScreen> createState() => _OrderDetailScreenState();
}

class _OrderDetailScreenState extends State<OrderDetailScreen> {
  Order? _order;
  bool _loading = true;
  String? _error;
  bool _changed = false;
  bool _cancelling = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final order = await context.graph.orders.get(widget.orderId);
      if (mounted) setState(() => _order = order);
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    }
    if (mounted) setState(() => _loading = false);
  }

  Future<void> _cancel() async {
    final ok = await UI.confirm(context,
        title: 'Cancel order', message: 'Do you want to cancel this order?', confirmText: 'Cancel order', destructive: true);
    if (!ok || !mounted) return;
    final orders = context.graph.orders;
    setState(() => _cancelling = true);
    try {
      final order = await orders.cancel(widget.orderId);
      _changed = true;
      if (mounted) {
        setState(() => _order = order);
        UI.toast(context, So.orderCancelled);
      }
    } catch (e) {
      if (mounted) UI.toast(context, e.toString(), error: true);
    }
    if (mounted) setState(() => _cancelling = false);
  }

  Future<void> _pay() async {
    final paid = await showPaymentSheet(context, order: _order!);
    if (paid == true) {
      _changed = true;
      _load();
    }
  }

  Future<void> _rate() async {
    final result = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      constraints: const BoxConstraints(maxWidth: 560),
      builder: (_) => _RateOrderSheet(order: _order!),
    );
    if (result == true) {
      _changed = true;
      _load();
    }
  }

  @override
  Widget build(BuildContext context) {
    final order = _order;
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) Navigator.pop(context, _changed);
      },
      child: Scaffold(
        appBar: AppBar(title: Text(order?.orderNumber ?? 'Order')),
        body: _loading && order == null
            ? const ListShimmer(count: 5, leadingSize: 0)
            : _error != null && order == null
                ? ErrorState(message: _error!, onRetry: _load)
                : RefreshIndicator.noSpinner(onRefresh: _load, child: _content(order!)),
      ),
    );
  }

  Widget _content(Order order) {
    final pad = Responsive.horizontalPadding(context);
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    return MaxWidth(
      maxWidth: 800,
      child: ListView(
        padding: EdgeInsets.all(pad),
        children: [
          _OrderTimeline(order: order),
          const SizedBox(height: 20),
          if (widget.justPlaced)
            Container(
              margin: const EdgeInsets.only(bottom: 16),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: AppColors.success.withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(14),
              ),
              child: const Row(
                children: [
                  Icon(Icons.check_circle_rounded, color: AppColors.success),
                  SizedBox(width: 10),
                  Expanded(child: Text('Thank you! Your order has been placed.')),
                ],
              ),
            ),
          SurfaceCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(order.orderNumber, style: const TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontWeight: FontWeight.w700, fontSize: 16)),
                          Text(Fmt.dateTime(order.createdAt), style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, color: muted, fontSize: 12)),
                        ],
                      ),
                    ),
                    StatusChip(order.status),
                  ],
                ),
                const SizedBox(height: 16),
                _StatusSteps(order: order),
              ],
            ),
          ),
          if (order.delivery != null) ...[
            const SizedBox(height: 16),
            _title('Delivery'),
            SurfaceCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(children: [
                    Icon(IconlyLight.send, color: AppColors.primary),
                    const SizedBox(width: 10),
                    Expanded(child: Text(Fmt.status(order.delivery!.status), style: const TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, fontWeight: FontWeight.w600))),
                    StatusChip(order.delivery!.status),
                  ]),
                  if (order.delivery!.driverName != null) ...[
                    const SizedBox(height: 10),
                    Text('Driver: ${order.delivery!.driverName}${order.delivery!.driverPhone == null ? '' : ' · ${order.delivery!.driverPhone}'}'),
                  ],
                  if (order.delivery!.vehicle != null) Text('Vehicle: ${order.delivery!.vehicle}', style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, color: muted)),
                  if (order.delivery!.deliveredAt != null)
                    Text('Delivered: ${Fmt.dateTime(order.delivery!.deliveredAt)}', style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, color: muted)),
                  if (order.delivery!.failureReason != null)
                    Text('Reason: ${order.delivery!.failureReason}', style: const TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, color: AppColors.error)),
                ],
              ),
            ),
          ],
          const SizedBox(height: 16),
          _title('Items'),
          SurfaceCard(
            child: Column(
              children: [
                for (final item in order.items)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 6),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(item.productName, style: const TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, fontWeight: FontWeight.w600)),
                              Text(
                                '${item.quantity} × ${Fmt.money(item.unitPrice)}${item.discountPercent > 0 ? '  (-${item.discountPercent.toStringAsFixed(0)}%)' : ''}',
                                style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, color: muted, fontSize: 12),
                              ),
                            ],
                          ),
                        ),
                        Text(Fmt.money(item.lineTotal), style: const TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, fontWeight: FontWeight.w600)),
                      ],
                    ),
                  ),
                const Divider(height: 22),
                _amount('Subtotal', order.subtotal),
                if (order.discountAmount > 0) _amount('Discount', -order.discountAmount, color: AppColors.success),
                if (order.taxAmount > 0) _amount('Tax', order.taxAmount),
                const SizedBox(height: 4),
                _amount('Total', order.total, bold: true),
                const SizedBox(height: 6),
                Row(children: [
                  Text('Payment', style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, color: muted)),
                  const Spacer(),
                  StatusChip(order.isPaid ? 'accept' : 'pending', label: order.isPaid ? 'Paid' : 'Not paid'),
                ]),
              ],
            ),
          ),
          if (order.address != null) ...[
            const SizedBox(height: 16),
            _title('Delivery address'),
            SurfaceCard(
              child: Row(
                children: [
                  Icon(IconlyLight.location, color: AppColors.primary),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(order.address!.name, style: const TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, fontWeight: FontWeight.w600)),
                        Text(order.address!.fullAddress),
                        Text(order.address!.phone, style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, color: muted)),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
          if (order.note != null) ...[
            const SizedBox(height: 16),
            _title('Note'),
            SurfaceCard(child: Text(order.note!)),
          ],
          if (order.rating != null) ...[
            const SizedBox(height: 16),
            _title('Your rating'),
            SurfaceCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  RatingStars(rating: order.rating!.toDouble(), size: 22),
                  if (order.ratingComment != null) ...[const SizedBox(height: 6), Text(order.ratingComment!)],
                ],
              ),
            ),
          ],
          const SizedBox(height: 24),
          if (order.canPay) ...[
            AppButton(label: 'Pay now · ${Fmt.money(order.total)}', icon: IconlyLight.wallet, onPressed: _pay),
            const SizedBox(height: 10),
          ],
          if (order.canRate) ...[
            AppButton(
              label: order.rating == null ? 'Rate this order' : 'Update rating',
              icon: IconlyLight.star,
              outlined: true,
              onPressed: _rate,
            ),
            const SizedBox(height: 10),
          ],
          if (order.canCancel)
            TextButton.icon(
              onPressed: _cancelling ? null : _cancel,
              style: TextButton.styleFrom(foregroundColor: AppColors.error),
              icon: const Icon(IconlyLight.close_square),
              label: _cancelling ? const ShimmerText('Cancelling...', color: AppColors.error) : const Text('Cancel order'),
            ),
          const SizedBox(height: 24),
        ],
      ),
    );
  }

  Widget _title(String text) => Padding(
        padding: const EdgeInsets.only(bottom: 8),
        child: Text(text, style: const TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontWeight: FontWeight.w700, fontSize: 16)),
      );

  Widget _amount(String label, double value, {bool bold = false, Color? color}) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 2),
        child: Row(children: [
          Text(label, style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, fontWeight: bold ? FontWeight.w700 : FontWeight.w400)),
          const Spacer(),
          Text(
            value < 0 ? '-${Fmt.money(-value)}' : Fmt.money(value),
            style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontWeight: bold ? FontWeight.w700 : FontWeight.w500, fontSize: bold ? 17 : 14, color: color),
          ),
        ]),
      );
}

/// Pending → Processing → Delivered progress line.
class _StatusSteps extends StatelessWidget {
  const _StatusSteps({required this.order});
  final Order order;

  @override
  Widget build(BuildContext context) {
    if (order.status == 'reject' || order.status == 'return') {
      return Row(children: [
        Icon(order.status == 'reject' ? IconlyBold.close_square : IconlyBold.arrow_left_square,
            color: AppColors.forStatus(order.status)),
        const SizedBox(width: 8),
        Text(order.status == 'reject' ? 'This order was cancelled.' : 'This order was returned.'),
      ]);
    }
    const steps = ['pending', 'process', 'confirm'];
    final current = steps.indexOf(order.status);
    return Row(
      children: [
        for (var i = 0; i < steps.length; i++) ...[
          Column(
            children: [
              CircleAvatar(
                radius: 14,
                backgroundColor: i <= current ? AppColors.primary : Theme.of(context).dividerColor,
                child: Icon(i < current || (i == current && i == 2) ? Icons.check_rounded : Icons.circle,
                    size: i <= current ? 16 : 8, color: AppColors.onPrimary),
              ),
              const SizedBox(height: 6),
              Text(Fmt.status(steps[i]), style: const TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 11)),
            ],
          ),
          if (i < steps.length - 1)
            Expanded(
              child: Container(
                height: 3,
                margin: const EdgeInsets.only(bottom: 20, left: 4, right: 4),
                color: i < current ? AppColors.primary : Theme.of(context).dividerColor,
              ),
            ),
        ],
      ],
    );
  }
}

class _RateOrderSheet extends StatefulWidget {
  const _RateOrderSheet({required this.order});
  final Order order;

  @override
  State<_RateOrderSheet> createState() => _RateOrderSheetState();
}

class _RateOrderSheetState extends State<_RateOrderSheet> {
  late int _rating = widget.order.rating ?? 0;
  late final _comment = TextEditingController(text: widget.order.ratingComment ?? '');
  bool _saving = false;

  @override
  void dispose() {
    _comment.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (_rating == 0) {
      UI.toast(context, 'Choose a rating', error: true);
      return;
    }
    setState(() => _saving = true);
    try {
      await context.graph.orders.rate(widget.order.id, _rating, _comment.text.trim());
      if (mounted) Navigator.pop(context, true);
    } catch (e) {
      if (mounted) UI.toast(context, e.toString(), error: true);
    }
    if (mounted) setState(() => _saving = false);
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.fromLTRB(20, 20, 20, MediaQuery.viewInsetsOf(context).bottom + 20),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text('How was your order?',
              textAlign: TextAlign.center, style: const TextStyle(fontFamily: AppFonts.family, fontSize: 22, fontWeight: AppFonts.title)),
          const SizedBox(height: 16),
          Center(child: RatingStars(rating: _rating.toDouble(), size: 40, onChanged: (v) => setState(() => _rating = v))),
          const SizedBox(height: 16),
          TextField(
            controller: _comment,
            maxLines: 3,
            decoration: const InputDecoration(labelText: 'Comment (optional)', alignLabelWithHint: true),
          ),
          const SizedBox(height: 16),
          AppButton(label: 'Submit rating', loading: _saving, loadingLabel: 'Saving...', onPressed: _save),
        ],
      ),
    );
  }
}

class _OrderTimeline extends StatelessWidget {
  const _OrderTimeline({required this.order});
  final Order order;

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    final rejected = order.status == 'reject';
    final returned = order.status == 'return';
    final delivered = order.delivery?.deliveredAt != null;
    final processing = order.status == 'process' || order.delivery?.pickedUpAt != null || delivered;
    final confirmed = order.status == 'confirm' || processing || delivered;
    final steps = [
      (title: 'Order Placed', detail: 'Your order #${order.orderNumber} was placed.', time: order.createdAt, done: true),
      (title: 'Pending', detail: 'Your order is waiting for confirmation.', time: order.createdAt, done: !rejected),
      (title: 'Confirmed', detail: 'Your order is confirmed and will move soon.', time: confirmed ? order.createdAt : null, done: confirmed),
      (title: 'Processing', detail: 'Your order is being prepared for delivery.', time: order.delivery?.pickedUpAt, done: processing),
      (title: 'Delivered', detail: delivered ? 'Your order has been delivered.' : 'Delivery is still on the way.', time: order.delivery?.deliveredAt, done: delivered),
    ];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (rejected || returned)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Text(
              rejected ? 'This order was rejected.' : 'This order was returned.',
              style: const TextStyle(fontFamily: AppFonts.family, fontSize: 13, fontWeight: FontWeight.w500, color: AppColors.error),
            ),
          ),
        for (var i = 0; i < steps.length; i++)
          IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SizedBox(
                  width: 64,
                  child: Text(
                    Fmt.clock(steps[i].time),
                    style: TextStyle(fontFamily: AppFonts.family, fontSize: 11, fontWeight: FontWeight.w500, color: muted),
                  ),
                ),
                SizedBox(
                  width: 28,
                  child: Column(
                    children: [
                      Container(
                        width: 22,
                        height: 22,
                        decoration: BoxDecoration(
                          color: steps[i].done ? AppColors.success : const Color(0xFFE7E2DA),
                          shape: BoxShape.circle,
                        ),
                        child: steps[i].done ? const Icon(Icons.check, size: 14, color: AppColors.white) : null,
                      ),
                      if (i < steps.length - 1)
                        Expanded(child: Container(width: 2, color: steps[i].done ? AppColors.success : const Color(0xFFE7E2DA))),
                    ],
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.only(bottom: 18),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(steps[i].title, style: TextStyle(fontFamily: AppFonts.family, fontSize: 15, fontWeight: FontWeight.w600, color: steps[i].done ? null : muted)),
                        const SizedBox(height: 2),
                        Text(steps[i].detail, style: TextStyle(fontFamily: AppFonts.family, fontSize: 12, fontWeight: FontWeight.w400, color: muted, height: 1.35)),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}
