/// Form validators matching the backend's rules.
class Validators {
  Validators._();

  static String? required(String? value, [String field = 'This field']) =>
      (value == null || value.trim().isEmpty) ? '$field is required' : null;

  static String? email(String? value) {
    if (value == null || value.trim().isEmpty) return 'Email is required';
    final ok = RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(value.trim());
    return ok ? null : 'Enter a valid email';
  }

  /// At least 8 characters with a letter and a number (same as the server).
  static String? password(String? value) {
    if (value == null || value.isEmpty) return 'Password is required';
    if (value.length < 8 || !RegExp(r'[A-Za-z]').hasMatch(value) || !RegExp(r'[0-9]').hasMatch(value)) {
      return 'At least 8 characters with a letter and a number';
    }
    if (value.length > 72) return 'Password is too long';
    return null;
  }

  static String? fullName(String? value) {
    if (value == null || value.trim().length < 2) return 'Enter your full name';
    if (value.trim().length > 120) return 'Name is too long';
    return null;
  }

  static String? optionalPhone(String? value) {
    if (value == null || value.trim().isEmpty) return null;
    return phone(value);
  }

  static String? phone(String? value) {
    if (value == null || value.trim().isEmpty) return 'Phone number is required';
    final digits = value.replaceAll(RegExp(r'[^0-9+]'), '');
    if (digits.length < 5) return 'Enter a valid phone number';
    if (value.trim().length > 30) return 'Phone number is too long';
    return null;
  }

  static String? minLength(String? value, int min, String field) {
    if (value == null || value.trim().length < min) return '$field must be at least $min characters';
    return null;
  }
}
