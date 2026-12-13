import 'package:ecommerce/core/utils/json_utils.dart';
import 'package:ecommerce/features/products/data/models/review.dart';

import 'package:ecommerce/core/network/api_client.dart';

ApiClient get _api => ApiClient.instance;

class ReviewService {
  static Future<List<Review>> mine() async => asList((await _api.get('/reviews/mine')).data, Review.fromJson);

  static Future<Review> create({required int productId, required int rating, String? title, String? comment}) async {
    final res = await _api.post('/reviews', body: {
      'productId': productId,
      'rating': rating,
      'title': title ?? '',
      'comment': comment ?? '',
    });
    return Review.fromJson(res.map);
  }

  static Future<Review> update(int id, {required int rating, String? title, String? comment}) async {
    final res = await _api.put('/reviews/$id', body: {
      'rating': rating,
      'title': title ?? '',
      'comment': comment ?? '',
    });
    return Review.fromJson(res.map);
  }

  static Future<void> delete(int id) => _api.delete('/reviews/$id');
}
