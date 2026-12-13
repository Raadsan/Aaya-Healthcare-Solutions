import 'package:flutter/foundation.dart';
import 'package:image_picker/image_picker.dart';

import 'package:ecommerce/core/network/api_client.dart';
import 'package:ecommerce/core/storage/local_storage.dart';
import 'package:ecommerce/features/auth/data/models/user.dart';
import 'package:ecommerce/features/auth/domain/usecases/auth_usecases.dart';
import 'package:ecommerce/core/error/api_exception.dart';

enum AuthStatus { unknown, authenticated, unauthenticated }

class AuthProvider extends ChangeNotifier {
  AuthProvider(this._auth) {
    final cached = LocalStorage.user;
    if (LocalStorage.token != null && cached != null) {
      user = AppUser.fromJson(cached);
    }
    ApiClient.instance.onUnauthorized = () {
      if (status == AuthStatus.authenticated) logout();
    };
  }

  final AuthUseCases _auth;
  AppUser? user;
  AuthStatus status = AuthStatus.unknown;

  bool get isLoggedIn => status == AuthStatus.authenticated && user != null;

  /// On start-up: confirm the saved token with `/auth/me`.
  Future<void> restoreSession() async {
    if (LocalStorage.token == null) {
      status = AuthStatus.unauthenticated;
      notifyListeners();
      return;
    }
    try {
      final data = await _auth.me();
      await _setUser(AppUser.fromAuth(data));
      status = AuthStatus.authenticated;
    } on ApiException catch (e) {
      if (e.isUnauthorized || e.statusCode == 403) {
        await LocalStorage.clearSession();
        user = null;
        status = AuthStatus.unauthenticated;
      } else {
        // Offline: continue with the cached user if there is one.
        status = user != null ? AuthStatus.authenticated : AuthStatus.unauthenticated;
      }
    }
    notifyListeners();
  }

  Future<AppUser> login(String email, String password) async {
    final data = await _auth.login(email.trim(), password);
    return _startSession(data);
  }

  Future<AppUser> register({
    required String fullName,
    required String email,
    required String password,
    String? phone,
  }) async {
    final data = await _auth.register(
      fullName: fullName.trim(),
      email: email.trim(),
      password: password,
      phone: phone?.trim(),
    );
    return _startSession(data);
  }

  Future<AppUser> _startSession(Map<String, dynamic> data) async {
    final account = AppUser.fromAuth(data);
    if (!account.isCustomer && !account.isDelivery) {
      throw ApiException('App-kan waxaa loogu talagalay macaamiisha iyo shaqaalaha keenista. Dashboard-ka web-ka isticmaal.');
    }
    await LocalStorage.setToken(data['token']?.toString());
    await _setUser(account);
    status = AuthStatus.authenticated;
    notifyListeners();
    return account;
  }

  Future<void> updateProfile({String? fullName, String? phone, XFile? image}) async {
    final data = await _auth.updateProfile(fullName: fullName, phone: phone, image: image);
    final updated = AppUser.fromJson(data);
    await _setUser(user!.copyWith(
      fullName: updated.fullName,
      phone: updated.phone,
      profileImage: updated.profileImage,
    ));
    notifyListeners();
  }

  Future<void> _setUser(AppUser value) async {
    user = value;
    await LocalStorage.setUser(value.toJson());
  }

  Future<void> logout() async {
    await LocalStorage.clearSession();
    user = null;
    status = AuthStatus.unauthenticated;
    notifyListeners();
  }
}
