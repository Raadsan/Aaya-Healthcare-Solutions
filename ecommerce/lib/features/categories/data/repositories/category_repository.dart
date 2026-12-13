import 'package:ecommerce/core/cache/disk_cache.dart';
import 'package:ecommerce/core/cache/memory_cache.dart';
import 'package:ecommerce/features/categories/data/models/category.dart';
import 'package:ecommerce/features/categories/data/services/category_service.dart';

class CategoryRepository {
  CategoryRepository(this._cache, this._disk);
  final MemoryCache _cache;
  final DiskCache _disk;
  static const _key = 'categories';
  static const _ttl = Duration(minutes: 15);

  List<Category>? peek() {
    final cached = _cache.peek<List<Category>>(_key);
    if (cached != null) return cached;
    final saved = _disk.maps(_key);
    if (saved == null) return null;
    final list = saved.map(Category.fromJson).toList();
    _cache.put(_key, list, _ttl);
    return list;
  }

  Future<List<Category>> list({bool force = false}) async {
    if (!force) {
      final hit = _cache.fresh<List<Category>>(_key);
      if (hit != null) return hit;
    }
    final list = await CategoryService.list();
    _cache.put(_key, list, _ttl);
    await _disk.saveMaps(_key, [for (final c in list) c.toJson()]);
    return list;
  }
}
