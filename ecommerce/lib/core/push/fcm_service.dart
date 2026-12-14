import 'dart:convert';

import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

import 'package:ecommerce/core/constants/app_config.dart';
import 'package:ecommerce/core/network/api_client.dart';
import 'package:ecommerce/core/push/notification_routes.dart';
import 'package:ecommerce/core/storage/local_storage.dart';
import 'package:ecommerce/features/auth/data/models/user.dart';
import 'package:ecommerce/firebase_options.dart';

@pragma('vm:entry-point')
Future<void> firebaseMessagingBackgroundHandler(RemoteMessage message) async {
  try {
    await FcmService.ensureFirebase();
  } catch (e) {
    debugPrint('FCM background handler: $e');
  }
}

class FcmService {
  static final _local = FlutterLocalNotificationsPlugin();
  static final navigatorKey = GlobalKey<NavigatorState>();
  static bool _ready = false;

  static Future<bool> ensureFirebase() async {
    if (Firebase.apps.isNotEmpty) return true;
    try {
      final androidReady = !kIsWeb && defaultTargetPlatform == TargetPlatform.android && DefaultFirebaseOptions.hasAndroidKeys;
      final iosReady = !kIsWeb && defaultTargetPlatform == TargetPlatform.iOS && DefaultFirebaseOptions.hasIosKeys;
      if (androidReady || iosReady) {
        await Firebase.initializeApp(options: DefaultFirebaseOptions.currentPlatform);
      } else {
        await Firebase.initializeApp();
      }
      return Firebase.apps.isNotEmpty;
    } catch (e) {
      debugPrint('Firebase.initializeApp failed: $e');
      try {
        if (Firebase.apps.isEmpty) await Firebase.initializeApp();
      } catch (_) {}
      return Firebase.apps.isNotEmpty;
    }
  }

  static Future<void> init() async {
    if (_ready) return;
    const android = AndroidInitializationSettings('@mipmap/ic_launcher');
    const darwin = DarwinInitializationSettings(
      requestAlertPermission: true,
      requestBadgePermission: true,
      requestSoundPermission: true,
    );
    await _local.initialize(
      settings: const InitializationSettings(android: android, iOS: darwin),
      onDidReceiveNotificationResponse: (response) {
        if (response.payload == null || response.payload!.isEmpty) return;
        try {
          handleTap(jsonDecode(response.payload!) as Map<String, dynamic>);
        } catch (_) {}
      },
    );

    final androidPlugin = _local.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>();
    await androidPlugin?.createNotificationChannel(
      const AndroidNotificationChannel(
        AppConfig.fcmChannelId,
        'Aaya notifications',
        description: 'Orders, deliveries, and account alerts',
        importance: Importance.max,
      ),
    );
    await androidPlugin?.requestNotificationsPermission();

    final ok = await ensureFirebase();
    if (!ok) return;

    final messaging = FirebaseMessaging.instance;
    await messaging.requestPermission(alert: true, badge: true, sound: true);
    FirebaseMessaging.onMessage.listen((message) {
      final note = message.notification;
      if (note == null) return;
      show(note.title ?? AppConfig.appName, note.body ?? '', data: message.data);
    });
    FirebaseMessaging.onMessageOpenedApp.listen((message) => handleTap(message.data));
    final initial = await messaging.getInitialMessage();
    if (initial != null) handleTap(initial.data);
    messaging.onTokenRefresh.listen((_) => saveToken());
    _ready = true;
    await saveToken();
  }

  static Future<void> show(String title, String body, {Map<String, dynamic>? data}) async {
    final android = AndroidNotificationDetails(
      AppConfig.fcmChannelId,
      'Aaya notifications',
      channelDescription: 'Orders, deliveries, and account alerts',
      importance: Importance.max,
      priority: Priority.high,
      styleInformation: BigTextStyleInformation(body, contentTitle: title),
    );
    const darwin = DarwinNotificationDetails(presentAlert: true, presentBadge: true, presentSound: true);
    await _local.show(
      id: DateTime.now().millisecondsSinceEpoch ~/ 1000,
      title: title,
      body: body,
      notificationDetails: NotificationDetails(android: android, iOS: darwin),
      payload: data == null ? null : jsonEncode(data),
    );
  }

  static Future<void> saveToken() async {
    if (Firebase.apps.isEmpty) return;
    try {
      final token = await FirebaseMessaging.instance.getToken();
      if (token == null || token.isEmpty) return;
      final cached = LocalStorage.user;
      final userId = cached == null ? null : AppUser.fromJson(cached).id;
      await ApiClient.instance.post('/notifications/save-token', body: {
        'token': token,
        if (userId != null && userId > 0) 'userId': userId,
      });
    } catch (e) {
      debugPrint('save FCM token failed: $e');
    }
  }

  static void handleTap(Map<String, dynamic> data, [int attempt = 0]) {
    final context = navigatorKey.currentContext;
    if (context == null) {
      if (attempt > 20) return;
      Future.delayed(const Duration(milliseconds: 250), () => handleTap(data, attempt + 1));
      return;
    }
    openNotificationFromPayload(context, data);
  }
}
