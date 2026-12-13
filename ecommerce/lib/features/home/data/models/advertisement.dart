import 'package:ecommerce/core/utils/json_utils.dart';

class Advertisement {
  Advertisement({required this.id, required this.title, required this.imageUrl, this.url});

  final int id;
  final String title;
  final String imageUrl;
  final String? url;

  factory Advertisement.fromJson(Map<String, dynamic> json) => Advertisement(
        id: asInt(json['id']),
        title: asString(json['title']),
        imageUrl: asString(json['imageUrl']),
        url: asStringOrNull(json['url']),
      );

  Map<String, dynamic> toJson() => {'id': id, 'title': title, 'imageUrl': imageUrl, 'url': url};
}
