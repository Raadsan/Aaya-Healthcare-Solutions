import 'package:image_picker/image_picker.dart';

import 'package:ecommerce/core/network/api_client.dart';

ApiClient get _api => ApiClient.instance;

class AuthService {
  static Future<Map<String, dynamic>> login(String email, String password) async =>
      (await _api.post('/auth/login', body: {'email': email, 'password': password})).map;

  static Future<Map<String, dynamic>> register({
    required String fullName,
    required String email,
    required String password,
    String? phone,
  }) async =>
      (await _api.post('/auth/register', body: {
        'fullName': fullName,
        'email': email,
        'password': password,
        if (phone != null && phone.isNotEmpty) 'phone': phone,
      }))
          .map;

  static Future<Map<String, dynamic>> me() async => (await _api.get('/auth/me')).map;

  static Future<Map<String, dynamic>> updateProfile({
    String? fullName,
    String? phone,
    XFile? image,
  }) async {
    final res = await _api.multipart('PUT', '/auth/profile', fields: {
      'fullName': ?fullName,
      'phone': ?phone,
    }, files: [
      if (image != null) UploadFile('profileImage', image),
    ]);
    return res.map;
  }

  static Future<void> changePassword(String current, String next) =>
      _api.put('/auth/change-password', body: {'currentPassword': current, 'newPassword': next});

  static Future<String> forgotPassword(String email) async =>
      (await _api.post('/auth/forgot-password', body: {'email': email})).message;

  static Future<void> verifyResetCode(String email, String code) =>
      _api.post('/auth/verify-reset-code', body: {'email': email, 'code': code});

  static Future<void> resetPassword(String email, String code, String password) =>
      _api.post('/auth/reset-password', body: {'email': email, 'code': code, 'password': password});
}
