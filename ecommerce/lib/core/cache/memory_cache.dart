import 'package:flutter/foundation.dart';

/// In-memory cache with a time limit. Expired values can still be shown
/// while a fresh copy is loaded in the background.
class MemoryCache {
  final Map<String, _Slot> _slots = {};

  T? fresh<T>(String key) {
    final slot = _slots[key];
    if (slot == null || slot.expires.isBefore(DateTime.now())) return null;
    final value = slot.value;
    return value is T ? value : null;
  }

  /// Last value, even when the time limit has passed.
  T? peek<T>(String key) {
    final value = _slots[key]?.value;
    return value is T ? value : null;
  }

  void put<T>(String key, T value, Duration ttl) {
    _slots[key] = _Slot(value, DateTime.now().add(ttl));
  }

  void dropPrefix(String prefix) {
    _slots.removeWhere((key, _) => key.startsWith(prefix));
  }

  void clear() => _slots.clear();
}

class _Slot {
  _Slot(this.value, this.expires);
  final Object? value;
  final DateTime expires;
}

/// Tells open pages that a slice of the cache was cleared, so they can refresh quietly.
class CacheBus extends ChangeNotifier {
  CacheBus();
  String lastPrefix = '';

  void invalidate(String prefix) {
    lastPrefix = prefix;
    notifyListeners();
  }
}
