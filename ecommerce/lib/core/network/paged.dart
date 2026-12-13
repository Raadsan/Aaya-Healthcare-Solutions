import 'package:ecommerce/core/utils/json_utils.dart';

class PageMeta {
  PageMeta({this.page = 1, this.limit = 10, this.total = 0, this.totalPages = 0, this.extra = const {}});

  final int page;
  final int limit;
  final int total;
  final int totalPages;
  final Map<String, dynamic> extra;

  bool get hasMore => page < totalPages;

  factory PageMeta.fromJson(Map<String, dynamic>? json) {
    final map = json ?? const {};
    return PageMeta(
      page: asInt(map['page'], 1),
      limit: asInt(map['limit'], 10),
      total: asInt(map['total']),
      totalPages: asInt(map['totalPages']),
      extra: map,
    );
  }
}

/// A page of results plus paging info.
class Paged<T> {
  Paged(this.items, this.meta);
  final List<T> items;
  final PageMeta meta;
}
