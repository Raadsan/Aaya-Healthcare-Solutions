import 'package:flutter/material.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:flutter/services.dart';
import 'package:iconly/iconly.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/utils/formatters.dart';
import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/shared/widgets/common.dart';
import 'package:ecommerce/features/delivery/data/models/delivery_assignment.dart';
import 'package:ecommerce/core/di/app_graph.dart';

/// One delivery with buttons to move it to the next status.
/// Pops with `true` if the status changed.
class DeliveryDetailScreen extends StatefulWidget {
  const DeliveryDetailScreen({super.key, required this.assignment});
  final DeliveryAssignment assignment;

  @override
  State<DeliveryDetailScreen> createState() => _DeliveryDetailScreenState();
}

class _DeliveryDetailScreenState extends State<DeliveryDetailScreen> {
  late DeliveryAssignment _a = widget.assignment;
  bool _changed = false;
  String? _saving;

  static const _flow = ['assigned', 'picked_up', 'on_the_way', 'delivered'];

  /// Next statuses the driver can choose from the current one.
  List<String> get _next => switch (_a.status) {
        'waiting' || 'assigned' => ['picked_up', 'failed'],
        'picked_up' => ['on_the_way', 'failed'],
        'on_the_way' => ['delivered', 'failed', 'return'],
        'failed' => ['return'],
        _ => const [],
      };

  Future<void> _update(String status) async {
    String? reason;
    String? notes;
    if (status == 'failed' || status == 'return') {
      final result = await _askReason(status);
      if (result == null) return;
      reason = status == 'failed' ? result : null;
      notes = status == 'return' ? result : null;
    } else if (status == 'delivered') {
      final ok = await UI.confirm(context,
          title: 'Confirm delivery', message: 'Mark order ${_a.orderNumber} as delivered?', confirmText: 'Delivered');
      if (!ok) return;
    }
    if (!mounted) return;
    final deliveries = context.graph.deliveries;
    setState(() => _saving = status);
    try {
      final updated = await deliveries.updateStatus(_a.id, status, notes: notes, failureReason: reason);
      _changed = true;
      if (mounted) {
        setState(() => _a = updated);
        UI.toast(context, 'Status updated to ${Fmt.status(status)}');
      }
    } catch (e) {
      if (mounted) UI.toast(context, e.toString(), error: true);
    }
    if (mounted) setState(() => _saving = null);
  }

  Future<String?> _askReason(String status) {
    final controller = TextEditingController();
    final formKey = GlobalKey<FormState>();
    return showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(status == 'failed' ? 'Why did the delivery fail?' : 'Return note'),
        content: Form(
          key: formKey,
          child: TextFormField(
            controller: controller,
            autofocus: true,
            maxLines: 3,
            decoration: const InputDecoration(hintText: 'e.g. Customer not reachable'),
            validator: (v) => (v == null || v.trim().isEmpty) ? 'Please add a reason' : null,
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          TextButton(
            onPressed: () {
              if (formKey.currentState!.validate()) Navigator.pop(ctx, controller.text.trim());
            },
            child: const Text('Save'),
          ),
        ],
      ),
    );
  }

  ({String label, IconData icon, Color color}) _action(String status) => switch (status) {
        'picked_up' => (label: 'Picked up', icon: IconlyLight.bag_2, color: AppColors.statusProcess),
        'on_the_way' => (label: 'On the way', icon: IconlyLight.send, color: AppColors.statusOnTheWay),
        'delivered' => (label: 'Delivered', icon: IconlyLight.tick_square, color: AppColors.success),
        'failed' => (label: 'Failed', icon: IconlyLight.close_square, color: AppColors.error),
        _ => (label: 'Returned', icon: IconlyLight.arrow_left_square, color: AppColors.statusReturn),
      };

  void _copy(String value) {
    Clipboard.setData(ClipboardData(text: value));
    UI.toast(context, 'Copied: $value');
  }

  @override
  Widget build(BuildContext context) {
    final pad = Responsive.horizontalPadding(context);
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    final step = _flow.indexOf(_a.status == 'waiting' ? 'assigned' : _a.status);

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) Navigator.pop(context, _changed);
      },
      child: Scaffold(
        appBar: AppBar(title: Text(_a.orderNumber)),
        body: MaxWidth(
          maxWidth: 760,
          child: ListView(
            padding: EdgeInsets.all(pad),
            children: [
              SurfaceCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(children: [
                      const Expanded(child: Text('Status', style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, fontWeight: FontWeight.w700))),
                      StatusChip(_a.status),
                    ]),
                    const SizedBox(height: 16),
                    if (step >= 0)
                      Row(
                        children: [
                          for (var i = 0; i < _flow.length; i++) ...[
                            Column(children: [
                              CircleAvatar(
                                radius: 13,
                                backgroundColor: i <= step ? AppColors.primary : Theme.of(context).dividerColor,
                                child: Icon(Icons.check_rounded, size: 15, color: AppColors.onPrimary),
                              ),
                              const SizedBox(height: 6),
                              Text(Fmt.status(_flow[i]), style: const TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 10.5)),
                            ]),
                            if (i < _flow.length - 1)
                              Expanded(
                                child: Container(
                                  height: 3,
                                  margin: const EdgeInsets.only(bottom: 18, left: 2, right: 2),
                                  color: i < step ? AppColors.primary : Theme.of(context).dividerColor,
                                ),
                              ),
                          ],
                        ],
                      )
                    else if (_a.failureReason != null)
                      Text('Reason: ${_a.failureReason}', style: const TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, color: AppColors.error)),
                    const SizedBox(height: 12),
                    Text('Assigned: ${Fmt.dateTime(_a.assignedAt)}', style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, color: muted, fontSize: 12)),
                    if (_a.pickedUpAt != null)
                      Text('Picked up: ${Fmt.dateTime(_a.pickedUpAt)}', style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, color: muted, fontSize: 12)),
                    if (_a.deliveredAt != null)
                      Text('Delivered: ${Fmt.dateTime(_a.deliveredAt)}', style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, color: muted, fontSize: 12)),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              const Text('Customer', style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontWeight: FontWeight.w700, fontSize: 16)),
              const SizedBox(height: 8),
              SurfaceCard(
                padding: EdgeInsets.zero,
                child: Column(
                  children: [
                    ListTile(leading: const Icon(IconlyLight.profile), title: Text(_a.contactName)),
                    if (_a.contactPhone != null)
                      ListTile(
                        leading: const Icon(IconlyLight.call),
                        title: Text(_a.contactPhone!),
                        trailing: const Icon(Icons.copy_rounded, size: 18),
                        onTap: () => _copy(_a.contactPhone!),
                      ),
                    if (_a.deliveryAddress != null)
                      ListTile(
                        leading: const Icon(IconlyLight.location),
                        title: Text(_a.deliveryAddress!),
                        trailing: const Icon(Icons.copy_rounded, size: 18),
                        onTap: () => _copy(_a.deliveryAddress!),
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              SurfaceCard(
                child: Row(children: [
                  const Text('Amount to collect'),
                  const Spacer(),
                  Text(Fmt.money(_a.orderTotal), style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontWeight: FontWeight.w700, fontSize: 18, color: AppColors.primary)),
                ]),
              ),
              if (_a.notes != null) ...[
                const SizedBox(height: 16),
                const Text('Notes', style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontWeight: FontWeight.w700, fontSize: 16)),
                const SizedBox(height: 8),
                SurfaceCard(child: Text(_a.notes!)),
              ],
              const SizedBox(height: 24),
              if (_next.isNotEmpty) ...[
                const Text('Update status', style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontWeight: FontWeight.w700, fontSize: 16)),
                const SizedBox(height: 10),
                for (final s in _next) ...[
                  Builder(builder: (context) {
                    final action = _action(s);
                    final primary = s == _next.first;
                    return primary
                        ? AppButton(
                            label: 'Mark as ${action.label}',
                            icon: action.icon,
                            loading: _saving == s,
                            loadingLabel: 'Updating...',
                            onPressed: _saving == null ? () => _update(s) : null,
                          )
                        : OutlinedButton.icon(
                            onPressed: _saving == null ? () => _update(s) : null,
                            style: OutlinedButton.styleFrom(
                              foregroundColor: action.color,
                              side: BorderSide(color: action.color),
                            ),
                            icon: Icon(action.icon),
                            label: Text('Mark as ${action.label}'),
                          );
                  }),
                  const SizedBox(height: 10),
                ],
              ],
              const SizedBox(height: 24),
            ],
          ),
        ),
      ),
    );
  }
}
