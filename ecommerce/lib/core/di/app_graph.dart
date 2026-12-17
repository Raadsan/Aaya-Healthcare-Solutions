import 'package:flutter/widgets.dart';
import 'package:get_storage/get_storage.dart';
import 'package:provider/provider.dart';

import 'package:ecommerce/core/cache/disk_cache.dart';
import 'package:ecommerce/core/cache/memory_cache.dart';
import 'package:ecommerce/features/auth/domain/usecases/auth_usecases.dart';
import 'package:ecommerce/features/cart/domain/usecases/cart_usecases.dart';
import 'package:ecommerce/features/categories/data/repositories/category_repository.dart';
import 'package:ecommerce/features/checkout/domain/usecases/checkout_usecases.dart';
import 'package:ecommerce/features/delivery/domain/usecases/delivery_usecases.dart';
import 'package:ecommerce/features/home/data/repositories/advertisement_repository.dart';
import 'package:ecommerce/features/notifications/domain/usecases/notification_usecases.dart';
import 'package:ecommerce/features/orders/domain/usecases/order_usecases.dart';
import 'package:ecommerce/features/products/data/repositories/product_repository_impl.dart';
import 'package:ecommerce/features/products/domain/repositories/product_repository.dart';
import 'package:ecommerce/features/products/domain/usecases/review_usecases.dart';
import 'package:ecommerce/features/profile/domain/usecases/settings_usecases.dart';
import 'package:ecommerce/features/requests/domain/usecases/request_usecases.dart';
import 'package:ecommerce/features/wishlist/domain/usecases/wishlist_usecases.dart';

/// One object graph for the app. Screens receive these use cases; they never call API services.
class AppGraph {
  AppGraph() {
    final disk = DiskCache(GetStorage());
    products = ProductUseCases(ProductRepositoryImpl(cache, disk));
    categories = CategoryRepository(cache, disk);
    banners = AdvertisementRepository(cache, disk);
    orders = OrderUseCases(cache);
    requests = RequestUseCases(cache);
    addresses = AddressUseCases(cache);
    payments = PaymentUseCases(cache);
    deliveryOptions = DeliveryOptionUseCases(cache);
    reviews = ReviewUseCases();
    deliveries = DeliveryUseCases();
    auth = AuthUseCases();
    notifications = NotificationUseCases();
    cart = CartUseCases();
    wishlist = WishlistUseCases();
    settings = SettingsUseCases();
  }

  final cache = MemoryCache();
  final bus = CacheBus();

  late final ProductUseCases products;
  late final CategoryRepository categories;
  late final AdvertisementRepository banners;
  late final OrderUseCases orders;
  late final RequestUseCases requests;
  late final AddressUseCases addresses;
  late final PaymentUseCases payments;
  late final DeliveryOptionUseCases deliveryOptions;
  late final ReviewUseCases reviews;
  late final DeliveryUseCases deliveries;
  late final AuthUseCases auth;
  late final NotificationUseCases notifications;
  late final CartUseCases cart;
  late final WishlistUseCases wishlist;
  late final SettingsUseCases settings;
}

extension AppGraphContext on BuildContext {
  AppGraph get graph => read<AppGraph>();
}
