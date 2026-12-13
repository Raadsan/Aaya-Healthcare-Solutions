import 'package:flutter/foundation.dart';

/// Server address. Override at build time with:
///   flutter run --dart-define=API_URL=http://192.168.1.10:5000
class AppConfig {
  AppConfig._();

  static const String appName = 'Aaya Healthcare';

  static const String _fromEnv = String.fromEnvironment('API_URL');

  /// Server origin without the trailing `/api`, e.g. http://10.0.2.2:5000
  static String get origin {
    if (_fromEnv.isNotEmpty) return _fromEnv.replaceAll(RegExp(r'/+$'), '');
    // The Android emulator reaches the host machine through 10.0.2.2.
    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
      return 'http://192.168.8.49:5000';
    }
    return 'http://localhost:5000';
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
}
