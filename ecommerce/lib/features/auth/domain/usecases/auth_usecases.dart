import 'package:image_picker/image_picker.dart';

import 'package:ecommerce/features/auth/data/services/auth_service.dart';

class AuthUseCases {
  Future<Map<String, dynamic>> login(String email, String password) => AuthService.login(email, password);
  Future<Map<String, dynamic>> register({
    required String fullName,
    required String email,
    required String password,
    String? phone,
  }) =>
      AuthService.register(fullName: fullName, email: email, password: password, phone: phone);

  Future<Map<String, dynamic>> me() => AuthService.me();
  Future<Map<String, dynamic>> updateProfile({String? fullName, String? phone, XFile? image}) =>
      AuthService.updateProfile(fullName: fullName, phone: phone, image: image);

  Future<void> changePassword(String current, String next) => AuthService.changePassword(current, next);
  Future<String> forgotPassword(String email) => AuthService.forgotPassword(email);
  Future<void> verifyResetCode(String email, String code) => AuthService.verifyResetCode(email, code);
  Future<void> resetPassword(String email, String code, String password) => AuthService.resetPassword(email, code, password);

  Future<Map<String, dynamic>> googleLogin({
    required String email,
    String? name,
    String? image,
    String? googleId,
    String? phone,
  }) =>
      AuthService.googleLogin(email: email, name: name, image: image, googleId: googleId, phone: phone);

  Future<Map<String, dynamic>> appleLogin({required String email, String? name, String? appleId}) =>
      AuthService.appleLogin(email: email, name: name, appleId: appleId);

  Future<void> deleteAccount() => AuthService.deleteAccount();
}
