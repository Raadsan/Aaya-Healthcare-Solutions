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
import 'package:ecommerce/core/push/notification_routes.dart';
import 'package:ecommerce/features/notifications/data/models/app_notification.dart';
import 'package:ecommerce/features/notifications/presentation/view_models/notification_provider.dart';

class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({super.key, this.showBack = true, this.onOpen});

  final bool showBack;

  /// Opens the related order / delivery for a notification, if the role supports it.
  final void Function(BuildContext context, AppNotification n)? onOpen;

  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  final _scroll = ScrollController();

  NotificationProvider get _notes => context.read<NotificationProvider>();

  @override
  void initState() {
    super.initState();
    _scroll.addListener(() {
      if (_scroll.position.pixels > _scroll.position.maxScrollExtent - 300) _notes.loadMore();
    });
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _notes.load();
    });
  }

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  Future<void> _open(int index) async {
    final n = _notes.items[index];
    await _notes.markRead(n.id);
    if (!mounted) return;
    if (widget.onOpen != null) {
      widget.onOpen!(context, n);
      return;
    }
    openNotificationRecord(context, n);
  }

  Future<void> _readAll() async {
    try {
      await _notes.markAllRead();
    } catch (e) {
      if (mounted) UI.toast(context, e.toString(), error: true);
    }
  }

  IconData _iconFor(AppNotification n) {
    final t = '${n.type} ${n.entityType ?? ''}'.toLowerCase();
    if (t.contains('deliver')) return IconlyLight.send;
    if (t.contains('order')) return IconlyLight.bag_2;
    if (t.contains('request')) return IconlyLight.paper;
    if (t.contains('pay')) return IconlyLight.wallet;
    return IconlyLight.notification;
  }

  @override
  Widget build(BuildContext context) {
    final pad = Responsive.horizontalPadding(context);
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    final notes = context.watch<NotificationProvider>();
    final items = notes.items;
    final hasUnread = items.any((n) => !n.isRead);
    return Scaffold(
      appBar: AppBar(
        automaticallyImplyLeading: widget.showBack,
        title: const Text('Notifications'),
        actions: [
          if (hasUnread) TextButton(onPressed: _readAll, child: const Text('Mark all read')),
          const SizedBox(width: 8),
        ],
      ),
      body: notes.loading && items.isEmpty
          ? const ListShimmer(count: 7, leadingSize: 44, itemHeight: 72)
          : notes.error != null && items.isEmpty
              ? ErrorState(message: notes.error!, onRetry: () => notes.load())
              : ShimmerPull(
                  onRefresh: () => notes.load(force: true),
                  shimmer: const ListShimmer(count: 7, leadingSize: 44, itemHeight: 72),
                  child: items.isEmpty
                      ? ListView(
                          physics: const AlwaysScrollableScrollPhysics(),
                          children: [
                            SizedBox(
                              height: MediaQuery.sizeOf(context).height * 0.55,
                              child: const EmptyState(
                                icon: IconlyLight.notification,
                                title: 'No notifications',
                                message: "You're all caught up.",
                              ),
                            ),
                          ],
                        )
                      : MaxWidth(
                          maxWidth: 800,
                          child: ListView.separated(
                            physics: const AlwaysScrollableScrollPhysics(),
                            controller: _scroll,
                            padding: EdgeInsets.fromLTRB(pad, 8, pad, 100),
                            itemCount: items.length + (notes.loadingMore ? 1 : 0),
                            separatorBuilder: (_, _) => const SizedBox(height: 8),
                            itemBuilder: (_, i) {
                              if (i >= items.length) return const ListShimmer(count: 1, leadingSize: 44, itemHeight: 72);
                              final n = items[i];
                              return Card(
                                color: n.isRead ? null : AppColors.primaryLight,
                                child: ListTile(
                                  onTap: () => _open(i),
                                  contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                                  leading: CircleAvatar(
                                    backgroundColor: AppColors.primary.withValues(alpha: 0.15),
                                    child: Icon(_iconFor(n), color: AppColors.primary, size: 20),
                                  ),
                                  title: Text(
                                    n.title,
                                    style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, fontWeight: n.isRead ? FontWeight.w500 : FontWeight.w700),
                                  ),
                                  subtitle: Text(
                                    '${n.message}\n${Fmt.timeAgo(n.createdAt)}',
                                    style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, color: muted, fontSize: 12.5),
                                  ),
                                  isThreeLine: true,
                                  trailing: n.isRead ? null : const CircleAvatar(radius: 4, backgroundColor: AppColors.primary),
                                ),
                              );
                            },
                          ),
                        ),
                ),
    );
  }
}
