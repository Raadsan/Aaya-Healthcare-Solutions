import 'package:flutter/material.dart';

import 'package:ecommerce/core/storage/local_storage.dart';
import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/features/profile/data/models/app_settings.dart';
import 'package:ecommerce/features/profile/domain/usecases/settings_usecases.dart';

/// Branding from the server settings plus the user's theme mode.
class AppProvider extends ChangeNotifier {
  AppProvider(this._settings) {
    _themeMode = _parseMode(LocalStorage.themeMode);
  }

  final SettingsUseCases _settings;
  AppSettings? settings;
  ThemeMode _themeMode = ThemeMode.system;

  ThemeMode get themeMode => _themeMode;
  String get companyName => AppColors.companyName;
  String? get logoUrl => settings?.logoUrl;

  /// Loads contact details from `GET /settings`. Colours and the company name stay local.
  Future<void> loadSettings() async {
    try {
      settings = await _settings.fetch();
      notifyListeners();
    } catch (_) {
      // Contact details stay empty when the server cannot be reached.
    }
  }

  Future<void> setThemeMode(ThemeMode mode) async {
    _themeMode = mode;
    await LocalStorage.setThemeMode(mode.name);
    notifyListeners();
  }

  static ThemeMode _parseMode(String value) => switch (value) {
        'light' => ThemeMode.light,
        'dark' => ThemeMode.dark,
        _ => ThemeMode.system,
      };
}
