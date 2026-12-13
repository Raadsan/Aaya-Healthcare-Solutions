import 'package:flutter/material.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:iconly/iconly.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/utils/formatters.dart';
import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/shared/widgets/common.dart';
import 'package:ecommerce/shared/widgets/shimmers.dart';
import 'package:ecommerce/features/orders/presentation/screens/order_detail_screen.dart';
import 'package:ecommerce/core/di/app_graph.dart';
import 'package:ecommerce/core/state/paged_resource.dart';
import 'package:ecommerce/features/orders/data/models/order.dart';

/// The customer's own orders, filtered by status with the tabs on top.
class OrdersScreen extends StatefulWidget {
  const OrdersScreen({super.key, this.tabIndex, this.current, this.standalone = false});

  /// When shown inside the shell: reload every time this tab is opened.
  final int? tabIndex;
  final ValueNotifier<int>? current;

  /// Opened from Settings → Orders (has a back button).
  final bool standalone;

  @override
  State<OrdersScreen> createState() => _OrdersScreenState();
}

const _statusTabs = [
  (value: null, label: 'All'),
  (value: 'pending', label: 'Pending'),
  (value: 'process', label: 'Processing'),
  (value: 'confirm', label: 'Delivered'),
  (value: 'reject', label: 'Cancelled'),
  (value: 'return', label: 'Returned'),
];

class _OrdersScreenState extends State<OrdersScreen> with SingleTickerProviderStateMixin {
  late final TabController _tabs = TabController(length: _statusTabs.length, vsync: this);
  late final List<GlobalKey<_OrderListState>> _lists = List.generate(_statusTabs.length, (_) => GlobalKey());
  Map<String, int> _counts = {};

  @override
  void initState() {
    super.initState();
    widget.current?.addListener(_onTabChanged);
  }

  @override
  void dispose() {
    widget.current?.removeListener(_onTabChanged);
    _tabs.dispose();
    super.dispose();
  }

  void _onTabChanged() {
    if (widget.current?.value != widget.tabIndex) return;
    _lists[_tabs.index].currentState?.reload();
  }

  void _setCounts(Map<String, dynamic> meta) {
    final raw = meta['counts'];
    if (raw is! Map) return;
    final counts = raw.map((k, v) => MapEntry('$k', (v as num?)?.toInt() ?? 0));
    if (counts.toString() != _counts.toString()) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) setState(() => _counts = counts);
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final total = _counts.values.fold<int>(0, (a, b) => a + b);
    return Scaffold(
      appBar: AppBar(
        automaticallyImplyLeading: widget.standalone,
        title: const Text('My orders'),
        bottom: TabBar(
          controller: _tabs,
          isScrollable: true,
          tabs: [
            for (final t in _statusTabs)
              Tab(
                text: _counts.isEmpty
                    ? t.label
                    : '${t.label} (${t.value == null ? total : (_counts[t.value] ?? 0)})',
              ),
          ],
        ),
      ),
      body: MaxWidth(
        maxWidth: 900,
        child: TabBarView(
          controller: _tabs,
          children: [
            for (var i = 0; i < _statusTabs.length; i++)
              _OrderList(key: _lists[i], status: _statusTabs[i].value, onMeta: _setCounts),
          ],
        ),
      ),
    );
  }
}

class _OrderList extends StatefulWidget {
  const _OrderList({super.key, required this.status, required this.onMeta});
  final String? status;
  final void Function(Map<String, dynamic>) onMeta;

  @override
  State<_OrderList> createState() => _OrderListState();
}

class _OrderListState extends State<_OrderList> with AutomaticKeepAliveClientMixin {
  final _scroll = ScrollController();
  PagedResource<Order>? _page;

  PagedResource<Order> get _list => _page!;

  @override
  bool get wantKeepAlive => true;

  void reload() => _list.load();

  @override
  void initState() {
    super.initState();
    final graph = context.graph;
    _page = PagedResource(
      fetch: (page) => graph.orders.list(status: widget.status, page: page),
      cache: graph.cache,
      cacheKey: 'orders:${widget.status ?? 'all'}',
      bus: graph.bus,
      watchPrefix: 'orders',
      onPage: (meta) => widget.onMeta(meta.extra),
    );
    _list.addListener(() {
      if (mounted) setState(() {});
    });
    _scroll.addListener(() {
      if (_scroll.position.pixels > _scroll.position.maxScrollExtent - 300) _list.loadMore();
    });
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _list.load();
    });
  }

  @override
  void dispose() {
    _scroll.dispose();
    _list.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);
    if (_list.loading && _list.items.isEmpty) {
      return RefreshIndicator.noSpinner(
        onRefresh: () => _list.load(force: true),
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          children: const [ListShimmer(count: 5, leadingSize: 0, itemHeight: 110)],
        ),
      );
    }
    if (_list.error != null && _list.items.isEmpty) return ErrorState(message: _list.error!, onRetry: () => _list.load(force: true));
    if (_list.items.isEmpty) {
      return RefreshIndicator.noSpinner(
        onRefresh: () => _list.load(force: true),
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          children: [
            SizedBox(
              height: MediaQuery.sizeOf(context).height * 0.55,
              child: EmptyState(
                icon: IconlyLight.document,
                title: widget.status == null ? 'No orders yet' : 'No ${Fmt.status(widget.status!).toLowerCase()} orders',
                message: 'Orders you place will appear here.',
              ),
            ),
          ],
        ),
      );
    }
    final pad = Responsive.horizontalPadding(context);
    return RefreshIndicator.noSpinner(
      onRefresh: () => _list.load(force: true),
      child: ListView.separated(
        controller: _scroll,
        physics: const AlwaysScrollableScrollPhysics(),
        padding: EdgeInsets.fromLTRB(pad, pad, pad, 100),
        itemCount: _list.items.length + (_list.loadingMore ? 1 : 0),
        separatorBuilder: (_, _) => const SizedBox(height: 12),
        itemBuilder: (_, i) {
          if (i >= _list.items.length) return const ListShimmer(count: 1, leadingSize: 0);
          return OrderCard(
            order: _list.items[i],
            onTap: () async {
              final changed = await UI.push<bool>(context, OrderDetailScreen(orderId: _list.items[i].id));
              if (changed == true && mounted) _list.load(force: true);
            },
          );
        },
      ),
    );
  }
}

class OrderCard extends StatelessWidget {
  const OrderCard({super.key, required this.order, required this.onTap});
  final Order order;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    final names = order.items.map((i) => i.productName).join(', ');
    return SurfaceCard(
      onTap: onTap,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(color: AppColors.primaryLight, borderRadius: BorderRadius.circular(12)),
                child: Icon(IconlyLight.bag_2, color: AppColors.primary),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(order.orderNumber, style: const TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, fontWeight: FontWeight.w700)),
                    Text(Fmt.dateTime(order.createdAt), style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, color: muted, fontSize: 12)),
                  ],
                ),
              ),
              StatusChip(order.status),
            ],
          ),
          const SizedBox(height: 12),
          Text(names.isEmpty ? '-' : names, maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, color: muted)),
          const Divider(height: 22),
          Row(
            children: [
              Text('${order.itemCount} item${order.itemCount == 1 ? '' : 's'}', style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, color: muted)),
              if (order.isPaid) ...[
                const SizedBox(width: 8),
                const StatusChip('accept', label: 'Paid'),
              ],
              const Spacer(),
              Text(Fmt.money(order.total), style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontWeight: FontWeight.w700, fontSize: 16, color: AppColors.primary)),
            ],
          ),
        ],
      ),
    );
  }
}
