import 'package:ecommerce/core/cache/disk_cache.dart';
import 'package:ecommerce/core/cache/memory_cache.dart';
import 'package:ecommerce/features/home/data/models/advertisement.dart';
import 'package:ecommerce/features/home/data/services/advertisement_service.dart';

class AdvertisementRepository {
  AdvertisementRepository(this._cache, this._disk);
  final MemoryCache _cache;
  final DiskCache _disk;
  static const _key = 'banners';
  static const _ttl = Duration(minutes: 10);

  List<Advertisement>? peek() {
    final cached = _cache.peek<List<Advertisement>>(_key);
    if (cached != null) return cached;
    final saved = _disk.maps(_key);
    if (saved == null) return null;
    final list = saved.map(Advertisement.fromJson).toList();
    _cache.put(_key, list, _ttl);
    return list;
  }

  Future<List<Advertisement>> list({bool force = false}) async {
    if (!force) {
      final hit = _cache.fresh<List<Advertisement>>(_key);
      if (hit != null) return hit;
    }
    final list = await AdvertisementService.list();
    _cache.put(_key, list, _ttl);
    await _disk.saveMaps(_key, [for (final a in list) a.toJson()]);
    return list;
  }
}
