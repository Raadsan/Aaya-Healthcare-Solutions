import 'package:ecommerce/features/profile/data/models/app_settings.dart';

import 'package:ecommerce/core/network/api_client.dart';

ApiClient get _api => ApiClient.instance;

class SettingsService {
  static Future<AppSettings> fetch() async => AppSettings.fromJson((await _api.get('/settings')).map);
}
