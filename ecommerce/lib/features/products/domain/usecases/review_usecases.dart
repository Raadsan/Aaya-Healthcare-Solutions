import 'package:ecommerce/features/products/data/models/review.dart';
import 'package:ecommerce/features/products/data/services/review_service.dart';

class ReviewUseCases {
  Future<List<Review>> mine() => ReviewService.mine();

  Future<Review> create({required int productId, required int rating, String? title, String? comment}) =>
      ReviewService.create(productId: productId, rating: rating, title: title, comment: comment);

  Future<Review> update(int id, {required int rating, String? title, String? comment}) =>
      ReviewService.update(id, rating: rating, title: title, comment: comment);

  Future<void> delete(int id) => ReviewService.delete(id);
}
