import 'package:flutter/material.dart';
import 'package:iconly/iconly.dart';

import 'package:ecommerce/core/utils/formatters.dart';
import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/shared/widgets/common.dart';
import 'package:ecommerce/shared/widgets/shimmers.dart';
import 'package:ecommerce/features/navigation/presentation/screens/delivery_shell.dart';
import 'package:ecommerce/features/delivery/presentation/widgets/delivery_widgets.dart';
import 'package:ecommerce/core/network/paged.dart';
import 'package:ecommerce/features/delivery/data/models/delivery_assignment.dart';
import 'package:ecommerce/core/di/app_graph.dart';

const _tabs = [
  (value: null, label: 'All'),
  (value: 'assigned', label: 'Assigned'),
  (value: 'picked_up', label: 'Picked up'),
  (value: 'on_the_way', label: 'On the way'),
  (value: 'delivered', label: 'Delivered'),
  (value: 'failed', label: 'Failed'),
  (value: 'return', label: 'Returned'),
];

/// Every delivery assigned to the driver, filtered by status.
class DeliveriesScreen extends StatefulWidget {
  const DeliveriesScreen({super.key});

  @override
  State<DeliveriesScreen> createState() => DeliveriesScreenState();
}

class DeliveriesScreenState extends State<DeliveriesScreen> with SingleTickerProviderStateMixin {
  late final TabController _controller = TabController(length: _tabs.length, vsync: this);
  int _reload = 0;

  void showStatus(String status) {
    final i = _tabs.indexWhere((t) => t.value == status);
    if (i >= 0) _controller.animateTo(i);
  }

  void reload() => setState(() => _reload++);

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('My deliveries'),
        automaticallyImplyLeading: false,
        bottom: TabBar(
          controller: _controller,
          isScrollable: true,
          tabs: [for (final t in _tabs) Tab(text: t.label)],
        ),
      ),
      body: MaxWidth(
        maxWidth: 900,
        child: TabBarView(
          controller: _controller,
          children: [for (final t in _tabs) _DeliveryList(key: ValueKey('${t.value}-$_reload'), status: t.value)],
        ),
      ),
    );
  }
}

class _DeliveryList extends StatefulWidget {
  const _DeliveryList({super.key, this.status});
  final String? status;

  @override
  State<_DeliveryList> createState() => _DeliveryListState();
}

class _DeliveryListState extends State<_DeliveryList> with AutomaticKeepAliveClientMixin {
  final _scroll = ScrollController();
  final List<DeliveryAssignment> _items = [];
  PageMeta? _meta;
  bool _loading = true;
  bool _loadingMore = false;
  String? _error;

  @override
  bool get wantKeepAlive => true;

  @override
  void initState() {
    super.initState();
    _scroll.addListener(() {
      if (_scroll.position.pixels > _scroll.position.maxScrollExtent - 300) _loadMore();
    });
    _load();
  }

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final page = await context.graph.deliveries.assignments(status: widget.status);
      if (!mounted) return;
      setState(() {
        _items
          ..clear()
          ..addAll(page.items);
        _meta = page.meta;
      });
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    }
    if (mounted) setState(() => _loading = false);
  }

  Future<void> _loadMore() async {
    if (_loading || _loadingMore || !(_meta?.hasMore ?? false)) return;
    setState(() => _loadingMore = true);
    try {
      final page = await context.graph.deliveries.assignments(status: widget.status, page: _meta!.page + 1);
      if (mounted) {
        setState(() {
          _items.addAll(page.items);
          _meta = page.meta;
        });
      }
    } catch (_) {}
    if (mounted) setState(() => _loadingMore = false);
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);
    if (_loading) return const ListShimmer(count: 4, leadingSize: 44, itemHeight: 130);
    if (_error != null) return ErrorState(message: _error!, onRetry: _load);
    if (_items.isEmpty) {
      return EmptyState(
        icon: IconlyLight.send,
        title: widget.status == null ? 'No deliveries yet' : 'Nothing ${Fmt.status(widget.status!).toLowerCase()}',
        message: 'Assigned orders will show up here.',
      );
    }
    final pad = Responsive.horizontalPadding(context);
    return RefreshIndicator.noSpinner(
      onRefresh: _load,
      child: ListView.separated(
        controller: _scroll,
        physics: const AlwaysScrollableScrollPhysics(),
        padding: EdgeInsets.fromLTRB(pad, pad, pad, 32),
        itemCount: _items.length + (_loadingMore ? 1 : 0),
        separatorBuilder: (_, _) => const SizedBox(height: 12),
        itemBuilder: (_, i) {
          if (i >= _items.length) return const ListShimmer(count: 1, leadingSize: 44);
          return DeliveryCard(assignment: _items[i], onTap: () => openDelivery(context, _items[i]));
        },
      ),
    );
  }
}
