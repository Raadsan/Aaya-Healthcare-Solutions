import 'package:ecommerce/features/profile/data/models/app_settings.dart';
import 'package:ecommerce/features/profile/data/services/settings_service.dart';

class SettingsUseCases {
  Future<AppSettings> fetch() => SettingsService.fetch();
}
