import 'dart:async';
import 'dart:convert';

import 'package:firebase_auth/firebase_auth.dart' as firebase_auth;
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:google_sign_in/google_sign_in.dart' as gsi;
import 'package:image_picker/image_picker.dart';
import 'package:sign_in_with_apple/sign_in_with_apple.dart';

import 'package:ecommerce/core/constants/app_config.dart';
import 'package:ecommerce/core/network/api_client.dart';
import 'package:ecommerce/core/push/fcm_service.dart';
import 'package:ecommerce/core/storage/local_storage.dart';
import 'package:ecommerce/features/auth/data/models/user.dart';
import 'package:ecommerce/features/auth/domain/usecases/auth_usecases.dart';
import 'package:ecommerce/core/error/api_exception.dart';

enum AuthStatus { unknown, authenticated, unauthenticated }

class AuthProvider extends ChangeNotifier {
  AuthProvider(this._auth) {
    final cached = LocalStorage.user;
    if (LocalStorage.token != null && cached != null) {
      final saved = AppUser.fromJson(cached);
      if (saved.isActive) {
        user = saved;
        status = AuthStatus.authenticated;
      } else {
        status = AuthStatus.unauthenticated;
      }
    } else {
      status = AuthStatus.unauthenticated;
    }
    ApiClient.instance.onUnauthorized = () {
      if (status == AuthStatus.authenticated) logout();
    };
  }

  final AuthUseCases _auth;
  AppUser? user;
  AuthStatus status = AuthStatus.unauthenticated;

  bool get isLoggedIn => status == AuthStatus.authenticated && user != null && user!.isActive;

  /// On start-up: confirm the saved token with `/auth/me`.
  Future<void> restoreSession() async {
    if (LocalStorage.token == null) {
      status = AuthStatus.unauthenticated;
      notifyListeners();
      return;
    }
    try {
      final data = await _auth.me();
      final account = AppUser.fromAuth(data);
      if (!account.isActive) {
        await LocalStorage.clearSession();
        user = null;
        status = AuthStatus.unauthenticated;
        notifyListeners();
        return;
      }
      await _setUser(account);
      status = AuthStatus.authenticated;
      FcmService.saveToken();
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
    if (!account.isActive) {
      throw ApiException('Account is inactive');
    }
    if (!account.isCustomer && !account.isDelivery) {
      throw ApiException('App-kan waxaa loogu talagalay macaamiisha iyo shaqaalaha keenista. Dashboard-ka web-ka isticmaal.');
    }
    await LocalStorage.setToken(data['token']?.toString());
    await _setUser(account);
    status = AuthStatus.authenticated;
    notifyListeners();
    FcmService.saveToken();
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
    unawaited(_signOutProviders());
  }

  Future<void> _signOutProviders() async {
    try {
      await gsi.GoogleSignIn().signOut();
      await firebase_auth.FirebaseAuth.instance.signOut();
    } catch (_) {}
  }

  Future<void> deleteAccount() async {
    await _auth.deleteAccount();
    await logout();
  }

  /// Null when the user cancels the Google sheet.
  Future<AppUser?> signInWithGoogle() async {
    try {
      final webClientId = AppConfig.googleWebClientId.trim();
      final googleUser = await gsi.GoogleSignIn(
        scopes: ['email'],
        serverClientId: webClientId.isEmpty ? null : webClientId,
      ).signIn();
      if (googleUser == null) return null;
      final auth = await googleUser.authentication;
      final credential = firebase_auth.GoogleAuthProvider.credential(
        accessToken: auth.accessToken,
        idToken: auth.idToken,
      );
      final firebaseUser = (await firebase_auth.FirebaseAuth.instance.signInWithCredential(credential)).user;
      if (firebaseUser == null || (firebaseUser.email ?? '').isEmpty) {
        throw ApiException('Google did not share an email');
      }
      return _startSession(
        await _auth.googleLogin(
          email: firebaseUser.email!,
          name: firebaseUser.displayName,
          image: firebaseUser.photoURL,
          googleId: firebaseUser.uid,
          phone: firebaseUser.phoneNumber,
        ),
      );
    } on firebase_auth.FirebaseAuthException catch (e) {
      if (e.code == 'canceled' || e.code == 'web-context-canceled') return null;
      rethrow;
    } on PlatformException catch (e) {
      if (e.code == 'sign_in_canceled' || e.code == 'ERROR_ABORTED_BY_USER') return null;
      rethrow;
    }
  }

  /// Null when the user cancels Apple login.
  Future<AppUser?> signInWithApple() async {
    try {
      const scopes = [AppleIDAuthorizationScopes.email, AppleIDAuthorizationScopes.fullName];
      final appleOs = !kIsWeb && (defaultTargetPlatform == TargetPlatform.iOS || defaultTargetPlatform == TargetPlatform.macOS);
      final appleCredential = appleOs
          ? await SignInWithApple.getAppleIDCredential(scopes: scopes)
          : await SignInWithApple.getAppleIDCredential(
              scopes: scopes,
              webAuthenticationOptions: WebAuthenticationOptions(
                clientId: AppConfig.appleServiceId,
                redirectUri: Uri.parse(AppConfig.appleRedirectUri),
              ),
            );

      final identityToken = appleCredential.identityToken;
      if (identityToken == null || identityToken.isEmpty) {
        throw ApiException('Apple did not return an identity token');
      }

      Map<String, dynamic> tokenPayload = {};
      try {
        tokenPayload = _decodeJwtPayload(identityToken);
      } catch (_) {}

      String? email = appleCredential.email ?? tokenPayload['email']?.toString();
      final givenName = appleCredential.givenName ?? '';
      final familyName = appleCredential.familyName ?? '';
      final fullName = '$givenName $familyName'.trim();
      final appleId = appleCredential.userIdentifier ?? tokenPayload['sub']?.toString();

      try {
        final oauth = firebase_auth.OAuthProvider('apple.com').credential(idToken: identityToken);
        final firebaseUser = (await firebase_auth.FirebaseAuth.instance.signInWithCredential(oauth)).user;
        email ??= firebaseUser?.email;
      } catch (e) {
        debugPrint('Firebase Apple credential optional: $e');
      }

      if (email == null || email.isEmpty) {
        throw ApiException('Apple did not share an email. Use Hide My Email or try again.');
      }

      return _startSession(await _auth.appleLogin(email: email, name: fullName.isEmpty ? null : fullName, appleId: appleId));
    } on SignInWithAppleAuthorizationException catch (e) {
      if (e.code == AuthorizationErrorCode.canceled) return null;
      throw ApiException(e.message);
    }
  }

  Map<String, dynamic> _decodeJwtPayload(String token) {
    final parts = token.split('.');
    if (parts.length < 2) return {};
    final normalized = base64Url.normalize(parts[1]);
    return jsonDecode(utf8.decode(base64Url.decode(normalized))) as Map<String, dynamic>;
  }
}
