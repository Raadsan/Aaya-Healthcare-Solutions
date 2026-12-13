import 'package:flutter/widgets.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;

import 'package:ecommerce/core/constants/app_config.dart';
import 'package:ecommerce/core/di/app_graph.dart';
import 'package:ecommerce/core/storage/local_storage.dart';
import 'package:ecommerce/features/auth/presentation/view_models/auth_provider.dart';

/// One socket for the whole app. It only listens for events the server already sends:
/// order changes, request changes, and new notifications.
class RealtimeClient extends ChangeNotifier with WidgetsBindingObserver {
  RealtimeClient(this.graph);

  final AppGraph graph;
  io.Socket? _socket;
  bool _started = false;
  DateTime? _pausedAt;

  void bind(AuthProvider auth) {
    auth.addListener(() {
      if (auth.isLoggedIn) {
        connect();
      } else if (auth.status == AuthStatus.unauthenticated) {
        disconnect();
      }
    });
    if (!_started) {
      _started = true;
      WidgetsBinding.instance.addObserver(this);
    }
  }

  void connect() {
    final token = LocalStorage.token;
    if (token == null || token.isEmpty) return;
    if (_socket != null) {
      if (_socket!.connected != true) _socket!.connect();
      return;
    }
    final socket = io.io(
      AppConfig.origin,
      io.OptionBuilder()
          .setTransports(['websocket'])
          .disableAutoConnect()
          .enableReconnection()
          .setReconnectionDelay(1000)
          .setAuth({'token': token})
          .build(),
    );
    socket.on('order:created', (_) => _refreshOrders());
    socket.on('order:updated', (_) => _refreshOrders());
    socket.on('request:updated', (_) => _refreshRequests());
    socket.on('notification:new', (_) => _refreshNotifications());
    socket.connect();
    _socket = socket;
  }

  void disconnect() {
    _socket?.dispose();
    _socket = null;
  }

  void _refreshOrders() {
    graph.orders.invalidate();
    graph.bus.invalidate('orders');
  }

  void _refreshRequests() {
    graph.requests.invalidate();
    graph.bus.invalidate('requests');
  }

  void _refreshNotifications() => graph.bus.invalidate('notifications');

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.paused) {
      _pausedAt = DateTime.now();
    } else if (state == AppLifecycleState.resumed) {
      connect();
      final away = _pausedAt == null ? Duration.zero : DateTime.now().difference(_pausedAt!);
      if (away.inSeconds >= 20) graph.bus.invalidate('*');
    }
  }

  @override
  void dispose() {
    if (_started) WidgetsBinding.instance.removeObserver(this);
    disconnect();
    super.dispose();
  }
}
