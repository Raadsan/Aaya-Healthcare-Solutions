import 'package:get_storage/get_storage.dart';

/// Thin wrapper over get_storage so keys live in one place.
class LocalStorage {
  LocalStorage._();

  static final GetStorage _box = GetStorage();

  static const _token = 'auth_token';
  static const _user = 'auth_user';
  static const _themeMode = 'theme_mode';
  static const _branding = 'branding';
  static const _onboarded = 'onboarded';
  static const _cart = 'cart';
  static const _wishlist = 'wishlist';

  static Future<void> init() => GetStorage.init();

  static String? get token => _box.read<String>(_token);
  static Future<void> setToken(String? value) =>
      value == null ? _box.remove(_token) : _box.write(_token, value);

  static Map<String, dynamic>? get user {
    final value = _box.read(_user);
    return value is Map ? Map<String, dynamic>.from(value) : null;
  }

  static Future<void> setUser(Map<String, dynamic>? value) =>
      value == null ? _box.remove(_user) : _box.write(_user, value);

  /// 'light', 'dark' or 'system'.
  static String get themeMode => _box.read<String>(_themeMode) ?? 'system';
  static Future<void> setThemeMode(String value) => _box.write(_themeMode, value);

  static Map<String, dynamic>? get branding {
    final value = _box.read(_branding);
    return value is Map ? Map<String, dynamic>.from(value) : null;
  }

  static Future<void> setBranding(Map<String, dynamic> value) => _box.write(_branding, value);

  static bool get onboarded => _box.read<bool>(_onboarded) ?? false;

  static Map<String, dynamic>? get cart {
    final value = _box.read(_cart);
    return value is Map ? Map<String, dynamic>.from(value) : null;
  }

  static Future<void> setCart(Map<String, dynamic>? value) =>
      value == null ? _box.remove(_cart) : _box.write(_cart, value);

  static List<Map<String, dynamic>>? get wishlist {
    final value = _box.read(_wishlist);
    if (value is! List) return null;
    return value.whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList();
  }

  static Future<void> setWishlist(List<Map<String, dynamic>>? value) =>
      value == null ? _box.remove(_wishlist) : _box.write(_wishlist, value);

  static Future<void> clearSession() async {
    await _box.remove(_token);
    await _box.remove(_user);
    await _box.remove(_cart);
    await _box.remove(_wishlist);
  }
}
