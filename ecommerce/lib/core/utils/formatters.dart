import 'package:ecommerce/core/constants/app_config.dart';

class Fmt {
  Fmt._();

  static String money(num value) {
    final fixed = value.toStringAsFixed(2);
    final parts = fixed.split('.');
    final whole = parts[0].replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ',');
    return '${AppConfig.currency}$whole.${parts[1]}';
  }

  static const _months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  static String date(DateTime? value) {
    if (value == null) return '-';
    return '${value.day} ${_months[value.month - 1]} ${value.year}';
  }

  static String clock(DateTime? value) {
    if (value == null) return '';
    final h = value.hour % 12 == 0 ? 12 : value.hour % 12;
    final m = value.minute.toString().padLeft(2, '0');
    return '$h:$m ${value.hour < 12 ? 'AM' : 'PM'}';
  }

  static String dateTime(DateTime? value) {
    if (value == null) return '-';
    final h = value.hour % 12 == 0 ? 12 : value.hour % 12;
    final m = value.minute.toString().padLeft(2, '0');
    return '${date(value)}, $h:$m ${value.hour < 12 ? 'AM' : 'PM'}';
  }

  static String timeAgo(DateTime? value) {
    if (value == null) return '';
    final diff = DateTime.now().difference(value);
    if (diff.inMinutes < 1) return 'Just now';
    if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
    if (diff.inHours < 24) return '${diff.inHours}h ago';
    if (diff.inDays < 7) return '${diff.inDays}d ago';
    return date(value);
  }

  /// Human label for any status value from the API.
  static String status(String value) {
    const labels = {
      'pending': 'Pending',
      'process': 'Processing',
      'confirm': 'Delivered',
      'reject': 'Cancelled',
      'return': 'Returned',
      'reviewing': 'Reviewing',
      'accept': 'Accepted',
      'waiting': 'Waiting',
      'assigned': 'Assigned',
      'picked_up': 'Picked up',
      'on_the_way': 'On the way',
      'delivered': 'Delivered',
      'failed': 'Failed',
    };
    return labels[value] ?? (value.isEmpty ? '-' : value[0].toUpperCase() + value.substring(1));
  }
}
