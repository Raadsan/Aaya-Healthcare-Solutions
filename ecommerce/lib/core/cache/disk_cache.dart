import 'dart:convert';

import 'package:get_storage/get_storage.dart';

/// Small JSON snapshots so the next launch can show the last data immediately.
class DiskCache {
  DiskCache(this._box);
  final GetStorage _box;

  List<Map<String, dynamic>>? maps(String key) {
    final raw = _box.read('cache.$key');
    if (raw is! List) return null;
    return [for (final item in raw) if (item is Map) Map<String, dynamic>.from(item)];
  }

  Future<void> saveMaps(String key, List<Map<String, dynamic>> value) => _box.write('cache.$key', value);

  Map<String, dynamic>? map(String key) {
    final raw = _box.read('cache.$key');
    if (raw is String) {
      final decoded = jsonDecode(raw);
      return decoded is Map ? Map<String, dynamic>.from(decoded) : null;
    }
    return raw is Map ? Map<String, dynamic>.from(raw) : null;
  }

  Future<void> saveMap(String key, Map<String, dynamic> value) => _box.write('cache.$key', value);
}
