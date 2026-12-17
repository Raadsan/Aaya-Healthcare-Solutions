import 'dart:async';

import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';

import 'package:ecommerce/core/di/app_graph.dart';
import 'package:ecommerce/core/network/realtime_client.dart';
import 'package:ecommerce/core/push/fcm_service.dart';
import 'package:ecommerce/core/storage/local_storage.dart';
import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/theme/app_theme.dart';
import 'package:ecommerce/features/auth/presentation/view_models/auth_provider.dart';
import 'package:ecommerce/features/cart/presentation/view_models/cart_provider.dart';
import 'package:ecommerce/features/navigation/presentation/screens/auth_gate.dart';
import 'package:ecommerce/features/notifications/presentation/view_models/notification_provider.dart';
import 'package:ecommerce/features/profile/presentation/view_models/app_provider.dart';
import 'package:ecommerce/features/wishlist/presentation/view_models/wishlist_provider.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setSystemUIOverlayStyle(AppTheme.overlay(Brightness.light));
  await LocalStorage.init();
  final graph = AppGraph();
  final auth = AuthProvider(graph.auth);
  final realtime = RealtimeClient(graph)..bind(auth);
  runApp(AayaApp(graph: graph, auth: auth, realtime: realtime));
  unawaited(_startPush());
}

Future<void> _startPush() async {
  try {
    await FcmService.ensureFirebase();
    FirebaseMessaging.onBackgroundMessage(firebaseMessagingBackgroundHandler);
    await FcmService.init();
  } catch (e) {
    debugPrint('Push init: $e');
  }
}

class AayaApp extends StatelessWidget {
  const AayaApp({super.key, required this.graph, required this.auth, required this.realtime});

  final AppGraph graph;
  final AuthProvider auth;
  final RealtimeClient realtime;

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        Provider<AppGraph>.value(value: graph),
        ChangeNotifierProvider<RealtimeClient>.value(value: realtime),
        ChangeNotifierProvider(create: (_) => AppProvider(graph.settings)),
        ChangeNotifierProvider<AuthProvider>.value(value: auth),
        ChangeNotifierProvider(create: (_) => CartProvider(graph.cart)),
        ChangeNotifierProvider(create: (_) => WishlistProvider(graph.wishlist)),
        ChangeNotifierProvider(create: (_) => NotificationProvider(graph.notifications)),
      ],
      child: Consumer<AppProvider>(
        builder: (context, app, _) => MaterialApp(
          title: 'Aaya',
          debugShowCheckedModeBanner: false,
          color: AppColors.backgroundLight,
          theme: AppTheme.light(),
          darkTheme: AppTheme.dark(),
          themeMode: app.themeMode,
          navigatorKey: FcmService.navigatorKey,
          home: const AuthGate(),
          builder: (context, child) {
            return AnnotatedRegion<SystemUiOverlayStyle>(
              value: AppTheme.overlay(Theme.of(context).brightness),
              child: child ?? const SizedBox.shrink(),
            );
          },
        ),
      ),
    );
  }
}
