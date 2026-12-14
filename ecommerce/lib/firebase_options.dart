import 'package:firebase_core/firebase_core.dart' show FirebaseOptions;
import 'package:flutter/foundation.dart' show defaultTargetPlatform, kIsWeb, TargetPlatform;

class DefaultFirebaseOptions {
  static FirebaseOptions get currentPlatform {
    if (kIsWeb) {
      throw UnsupportedError('Web Firebase is not configured.');
    }
    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        return android;
      case TargetPlatform.iOS:
        return ios;
      default:
        throw UnsupportedError('Add Firebase options for this platform.');
    }
  }

  static bool get hasAndroidKeys => android.apiKey != 'REPLACE_ME';
  static bool get hasIosKeys => ios.apiKey != 'REPLACE_ME';

  static const FirebaseOptions android = FirebaseOptions(
    apiKey: 'AIzaSyD4pKeV32p9XMsvck5YW0vUkfEe1H-lFFI',
    appId: '1:931956385630:android:33fa7da2d164badff111cf',
    messagingSenderId: '931956385630',
    projectId: 'aaya-healthcare-solution',
    storageBucket: 'aaya-healthcare-solution.firebasestorage.app',
  );

  static const FirebaseOptions ios = FirebaseOptions(
    apiKey: 'AIzaSyDqdRsh0av5j96tXeQEZCTywqlF2UMBTUA',
    appId: '1:931956385630:ios:a71e3f9d7110ea91f111cf',
    messagingSenderId: '931956385630',
    projectId: 'aaya-healthcare-solution',
    storageBucket: 'aaya-healthcare-solution.firebasestorage.app',
    iosBundleId: 'com.raadsan.aayahealthcare',
    iosClientId: '931956385630-hpr1jcofnhi8h74jdeb1aosq2uqkoav4.apps.googleusercontent.com',
  );
}
