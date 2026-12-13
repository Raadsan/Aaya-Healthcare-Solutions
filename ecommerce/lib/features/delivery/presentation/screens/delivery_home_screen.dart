import 'package:flutter/material.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:iconly/iconly.dart';
import 'package:provider/provider.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/features/auth/presentation/view_models/auth_provider.dart';
import 'package:ecommerce/shared/widgets/common.dart';
import 'package:ecommerce/shared/widgets/shimmers.dart';
import 'package:ecommerce/features/navigation/presentation/screens/delivery_shell.dart';
import 'package:ecommerce/features/delivery/presentation/widgets/delivery_widgets.dart';
import 'package:ecommerce/features/delivery/data/models/delivery_assignment.dart';
import 'package:ecommerce/core/di/app_graph.dart';

/// Driver dashboard: counts per status and the deliveries to do now.
class DeliveryHomeScreen extends StatefulWidget {
  const DeliveryHomeScreen({super.key});

  @override
  State<DeliveryHomeScreen> createState() => DeliveryHomeScreenState();
}

class DeliveryHomeScreenState extends State<DeliveryHomeScreen> {
  static const _stats = [
    (status: 'assigned', label: 'Assigned', icon: IconlyLight.time_circle),
    (status: 'picked_up', label: 'Picked up', icon: IconlyLight.bag_2),
    (status: 'on_the_way', label: 'On the way', icon: IconlyLight.send),
    (status: 'delivered', label: 'Delivered', icon: IconlyLight.tick_square),
    (status: 'failed', label: 'Failed', icon: IconlyLight.close_square),
    (status: 'return', label: 'Returned', icon: IconlyLight.arrow_left_square),
  ];

  Map<String, int> _counts = {};
  List<DeliveryAssignment> _active = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    reload();
  }

  Future<void> reload() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    final deliveries = context.graph.deliveries;
    try {
      final counts = await Future.wait(_stats.map((s) => deliveries.count(status: s.status)));
      // Active work: everything not finished yet, newest first.
      final lists = await Future.wait([
        deliveries.assignments(status: 'on_the_way', limit: 20),
        deliveries.assignments(status: 'picked_up', limit: 20),
        deliveries.assignments(status: 'assigned', limit: 20),
        deliveries.assignments(status: 'waiting', limit: 20),
      ]);
      if (!mounted) return;
      setState(() {
        _counts = {for (var i = 0; i < _stats.length; i++) _stats[i].status: counts[i]};
        _active = lists.expand((p) => p.items).toList();
      });
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    }
    if (mounted) setState(() => _loading = false);
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user;
    final pad = Responsive.horizontalPadding(context);
    final width = Responsive.width(context);
    final columns = width >= 1100 ? 6 : width >= 600 ? 3 : 2;

    return Scaffold(
      body: SafeArea(
        child: RefreshIndicator.noSpinner(
          onRefresh: reload,
          child: MaxWidth(
            child: ListView(
              padding: EdgeInsets.all(pad),
              children: [
                Row(
                  children: [
                    Avatar(imageUrl: user?.profileImage, initials: user?.initials ?? '?', size: 48),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Hi, ${(user?.fullName ?? '').split(' ').first}',
                              style: const TextStyle(fontFamily: AppFonts.family, fontSize: 16, fontWeight: AppFonts.title)),
                          Text('Ready for today\'s deliveries?',
                              style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, color: Theme.of(context).colorScheme.onSurfaceVariant, fontSize: 13)),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 20),
                if (_error != null && !_loading)
                  ErrorState(message: _error!, onRetry: reload)
                else ...[
                  GridView.count(
                    crossAxisCount: columns,
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    mainAxisSpacing: 12,
                    crossAxisSpacing: 12,
                    childAspectRatio: 1.5,
                    children: [
                      for (final s in _stats)
                        _loading
                            ? const AppShimmer(child: ShimmerBox(radius: 16))
                            : _StatCard(
                                label: s.label,
                                icon: s.icon,
                                count: _counts[s.status] ?? 0,
                                color: AppColors.forStatus(s.status),
                                onTap: () => DeliveryShell.of(context)?.select(1, status: s.status),
                              ),
                    ],
                  ),
                  const SizedBox(height: 24),
                  const SectionHeader(title: 'To deliver now'),
                  const SizedBox(height: 8),
                  if (_loading)
                    const ListShimmer(count: 3, leadingSize: 44, itemHeight: 120)
                  else if (_active.isEmpty)
                    const EmptyState(
                      icon: IconlyLight.tick_square,
                      title: 'No active deliveries',
                      message: 'New assignments will show up here.',
                    )
                  else
                    for (final a in _active) ...[
                      DeliveryCard(assignment: a, onTap: () => openDelivery(context, a)),
                      const SizedBox(height: 12),
                    ],
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _StatCard extends StatelessWidget {
  const _StatCard({required this.label, required this.icon, required this.count, required this.color, required this.onTap});

  final String label;
  final IconData icon;
  final int count;
  final Color color;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return SurfaceCard(
      onTap: onTap,
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(color: color.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(10)),
            child: Icon(icon, color: color, size: 20),
          ),
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text('$count', style: const TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 22, fontWeight: FontWeight.w700)),
              const SizedBox(width: 6),
              Expanded(
                child: Text(label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, color: Theme.of(context).colorScheme.onSurfaceVariant, fontSize: 12)),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
