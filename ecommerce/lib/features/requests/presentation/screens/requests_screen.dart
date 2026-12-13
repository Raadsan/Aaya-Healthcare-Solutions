import 'package:flutter/material.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:iconly/iconly.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/utils/formatters.dart';
import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/shared/widgets/common.dart';
import 'package:ecommerce/shared/widgets/shimmers.dart';
import 'package:ecommerce/features/requests/presentation/screens/create_request_screen.dart';
import 'package:ecommerce/features/requests/data/models/customer_request.dart';
import 'package:ecommerce/core/di/app_graph.dart';

/// Requests the customer has sent and the store's answer.
class RequestsScreen extends StatefulWidget {
  const RequestsScreen({super.key});

  @override
  State<RequestsScreen> createState() => _RequestsScreenState();
}

class _RequestsScreenState extends State<RequestsScreen> {
  List<CustomerRequest> _items = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    final cached = context.graph.requests.peek();
    if (cached != null) {
      _items = cached;
      _loading = false;
    }
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _load();
    });
  }

  Future<void> _load({bool force = false}) async {
    if (_items.isEmpty) {
      setState(() {
        _loading = true;
        _error = null;
      });
    }
    try {
      final list = await context.graph.requests.mine(force: force);
      if (mounted) setState(() => _items = list);
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    }
    if (mounted) setState(() => _loading = false);
  }

  Future<void> _delete(CustomerRequest r) async {
    final ok = await UI.confirm(context,
        title: 'Delete request', message: 'Delete this pending request?', confirmText: 'Delete', destructive: true);
    if (!ok || !mounted) return;
    final requests = context.graph.requests;
    try {
      await requests.delete(r.id);
      _load();
    } catch (e) {
      if (mounted) UI.toast(context, e.toString(), error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final pad = Responsive.horizontalPadding(context);
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    return Scaffold(
      appBar: AppBar(title: const Text('My requests')),
      floatingActionButton: FloatingActionButton(
        heroTag: 'new-request',
        onPressed: () async {
          await UI.push(context, const CreateRequestScreen());
          _load();
        },
        child: const Icon(IconlyBold.plus),
      ),
      body: _loading
          ? const ListShimmer(count: 4, leadingSize: 72, itemHeight: 100)
          : _error != null
              ? ErrorState(message: _error!, onRetry: _load)
              : ShimmerPull(
                      onRefresh: () => _load(force: true),
                      shimmer: const ListShimmer(count: 4, leadingSize: 72, itemHeight: 100),
                      child: _items.isEmpty
                          ? ListView(
                              physics: const AlwaysScrollableScrollPhysics(),
                              children: [
                                SizedBox(
                                  height: MediaQuery.sizeOf(context).height * 0.55,
                                  child: const EmptyState(
                                    icon: IconlyLight.paper,
                                    title: 'No requests yet',
                                    message: 'Tap + to send a photo of a product you need.',
                                  ),
                                ),
                              ],
                            )
                          : MaxWidth(
                        maxWidth: 800,
                        child: ListView.separated(
                          physics: const AlwaysScrollableScrollPhysics(),
                          padding: EdgeInsets.fromLTRB(pad, pad, pad, 100),
                          itemCount: _items.length,
                          separatorBuilder: (_, _) => const SizedBox(height: 12),
                          itemBuilder: (_, i) {
                            final r = _items[i];
                            return SurfaceCard(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Text('Request #${r.id}', style: const TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, fontWeight: FontWeight.w700)),
                                      const SizedBox(width: 8),
                                      Text(Fmt.timeAgo(r.createdAt), style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, color: muted, fontSize: 12)),
                                      const Spacer(),
                                      StatusChip(r.status),
                                    ],
                                  ),
                                  const SizedBox(height: 10),
                                  SizedBox(
                                    height: 72,
                                    child: ListView.separated(
                                      scrollDirection: Axis.horizontal,
                                      itemCount: r.images.length,
                                      separatorBuilder: (_, _) => const SizedBox(width: 8),
                                      itemBuilder: (_, j) => GestureDetector(
                                        onTap: () => _openImage(context, r.images[j]),
                                        child: AppImage(r.images[j], width: 72, height: 72, radius: 12),
                                      ),
                                    ),
                                  ),
                                  const SizedBox(height: 10),
                                  Text(r.description),
                                  if (r.adminNote != null) ...[
                                    const SizedBox(height: 10),
                                    Container(
                                      width: double.infinity,
                                      padding: const EdgeInsets.all(10),
                                      decoration: BoxDecoration(
                                        color: AppColors.forStatus(r.status).withValues(alpha: 0.1),
                                        borderRadius: BorderRadius.circular(10),
                                      ),
                                      child: Text('Store reply: ${r.adminNote}'),
                                    ),
                                  ],
                                  if (r.canDelete)
                                    Align(
                                      alignment: Alignment.centerRight,
                                      child: TextButton.icon(
                                        onPressed: () => _delete(r),
                                        style: TextButton.styleFrom(foregroundColor: AppColors.error),
                                        icon: const Icon(IconlyLight.delete, size: 18),
                                        label: const Text('Delete'),
                                      ),
                                    ),
                                ],
                              ),
                            );
                          },
                        ),
                      ),
                    ),
    );
  }

  void _openImage(BuildContext context, String url) {
    showDialog(
      context: context,
      builder: (ctx) => Dialog(
        insetPadding: const EdgeInsets.all(16),
        child: InteractiveViewer(child: AppImage(url, fit: BoxFit.contain, radius: 16)),
      ),
    );
  }
}
