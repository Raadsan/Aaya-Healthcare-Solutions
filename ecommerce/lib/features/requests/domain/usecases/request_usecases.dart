import 'package:image_picker/image_picker.dart';

import 'package:ecommerce/core/cache/memory_cache.dart';
import 'package:ecommerce/features/requests/data/models/customer_request.dart';
import 'package:ecommerce/features/requests/data/services/request_service.dart';

class RequestUseCases {
  RequestUseCases(this.cache);
  final MemoryCache cache;
  static const key = 'requests';

  List<CustomerRequest>? peek() => cache.peek<List<CustomerRequest>>(key);

  Future<List<CustomerRequest>> mine({bool force = false}) async {
    if (!force) {
      final hit = cache.fresh<List<CustomerRequest>>(key);
      if (hit != null) return hit;
    }
    final list = await RequestService.mine();
    cache.put(key, list, const Duration(seconds: 30));
    return list;
  }

  Future<CustomerRequest> create({
    required List<XFile> images,
    required String description,
  }) async {
    final created = await RequestService.create(images: images, description: description);
    cache.dropPrefix(key);
    return created;
  }

  Future<void> delete(int id) async {
    await RequestService.delete(id);
    cache.dropPrefix(key);
  }

  void invalidate() => cache.dropPrefix(key);
}
