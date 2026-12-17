import 'package:flutter/foundation.dart';

/// Server address. Override at build time with:
///   flutter run --dart-define=API_URL=http://192.168.1.10:9009
class AppConfig {
  AppConfig._();

  static const String appName = 'Aaya Healthcare';

  static const String _fromEnv = String.fromEnvironment('API_URL');

  /// Server origin without the trailing `/api`, e.g. http://10.0.2.2:9009
  static String get origin {
    if (_fromEnv.isNotEmpty) return _fromEnv.replaceAll(RegExp(r'/+$'), '');
    // The Android emulator reaches the host machine through 10.0.2.2.
    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
      // return 'http://192.168.8.49:9009';
      return 'http://167.86.104.132:9009';
    }
    return 'http://localhost:9009';
  }

  static String get apiUrl => '$origin/api';

  /// Turns a stored image path into a full URL. S3 links are already absolute;
  /// local uploads come back as `/uploads/...`.
  static String? imageUrl(String? path) {
    if (path == null || path.trim().isEmpty) return null;
    final value = path.trim();
    if (value.startsWith('http://') || value.startsWith('https://')) return value;
    if (value.startsWith('data:')) return value;
    return value.startsWith('/') ? '$origin$value' : '$origin/$value';
  }

  static const String currency = '\$';

  /// Android/web Apple login (Services ID). Override:
  ///   --dart-define=APPLE_SERVICE_ID=com.your.bundle.signin
  static const String appleServiceId = String.fromEnvironment(
    'APPLE_SERVICE_ID',
    defaultValue: 'com.raadsan.aayahealthcare.signin',
  );

  /// Firebase Google Web client ID (needed so Android returns an idToken).
  static const String googleWebClientId = String.fromEnvironment(
    'GOOGLE_WEB_CLIENT_ID',
    defaultValue: '931956385630-9fn8qs6hsbf3pem0a8vrchfplmjb4m66.apps.googleusercontent.com',
  );

  /// HTTPS return URL registered on the Apple Services ID.
  static const String appleRedirectUri = String.fromEnvironment(
    'APPLE_REDIRECT_URI',
    defaultValue: 'https://aayahealthcaresolutions.com/auth/apple/callback',
  );

  static const String fcmChannelId = 'aaya_notifications';
}
