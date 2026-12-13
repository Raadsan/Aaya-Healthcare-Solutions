import 'package:ecommerce/core/utils/json_utils.dart';
import 'package:ecommerce/features/categories/data/models/category.dart';

import 'package:ecommerce/core/network/api_client.dart';

ApiClient get _api => ApiClient.instance;

class CategoryService {
  static Future<List<Category>> list() async {
    final res = await _api.get('/categories', query: {'isActive': 'true'});
    return asList(res.data, Category.fromJson);
  }
}
