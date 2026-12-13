import 'package:ecommerce/core/error/api_exception.dart';

/// User-facing status text. Screens show these instead of raw exceptions.
class So {
  So._();

  static const retry = 'Isku day mar kale';
  static const loading = 'Waa la soo rarayaa...';
  static const refreshing = 'Waa la cusboonaysiinayaa...';
  static const saving = 'Waa la kaydinayaa...';
  static const sending = 'Waa la dirayaa...';
  static const uploading = 'Sawirrada waa la diraa...';
  static const signingIn = 'Waa la gelayaa...';
  static const adding = 'Waa lagu darayaa...';

  static const addedToCart = 'added to cart';
  static const chooseOption = 'choose option';
  static const needAddress = 'need address';
  static const needPhoto = 'need photo';
  static const requestSent = 'request sent';
  static const photoTooBig = 'photo too big';
  static const addedToWishlist = 'added to wishlist';
  static const removedFromWishlist = 'removed from wishlist';
  static const profileSaved = 'profile saved';
  static const passwordChanged = 'password changed';
  static const orderCancelled = 'order cancelled';
  static const reviewThanks = 'review thanks';
  static const chooseRating = 'choose rating';
  static const copied = 'copied';
  static const paymentOk = 'payment ok';
  static const codeSent = 'code sent';
  static const passwordReset = 'password reset';
  static const welcome = 'welcome';
  static const cannotOpenImages = 'cannot open images';
  static const outOfStock = 'out of stock';
  static const inStock = 'in stock';

  static String of(Object error) {
    if (error is ApiException) return error.message;
    final text = error.toString();
    if (text.startsWith('Exception: ')) return text.substring(11);
    return text;
  }
}
