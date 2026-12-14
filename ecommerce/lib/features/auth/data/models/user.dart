import 'package:ecommerce/core/utils/json_utils.dart';

class AppUser {
  AppUser({
    required this.id,
    required this.fullName,
    required this.email,
    this.phone,
    this.profileImage,
    required this.roleName,
    this.customerId,
    this.customerCode,
    this.isActive = true,
  });

  final int id;
  final String fullName;
  final String email;
  final String? phone;
  final String? profileImage;
  final String roleName;
  final int? customerId;
  final String? customerCode;
  final bool isActive;

  static const customerRole = 'Customer';
  static const deliveryRole = 'Delivery';

  bool get isCustomer => roleName == customerRole;
  bool get isDelivery => roleName == deliveryRole;

  String get initials {
    final parts = fullName.trim().split(RegExp(r'\s+')).where((p) => p.isNotEmpty).toList();
    if (parts.isEmpty) return '?';
    if (parts.length == 1) return parts.first[0].toUpperCase();
    return (parts.first[0] + parts.last[0]).toUpperCase();
  }

  /// Builds from `{ user, customerId, customer }` as returned by login, register and /auth/me.
  factory AppUser.fromAuth(Map<String, dynamic> json) {
    final user = asMap(json['user']);
    final customer = asMap(json['customer']);
    return AppUser.fromJson({
      ...user,
      'customerId': json['customerId'] ?? customer['id'],
      'customerCode': customer['customerCode'],
    });
  }

  factory AppUser.fromJson(Map<String, dynamic> json) {
    final role = asMap(json['role']);
    return AppUser(
      id: asInt(json['id']),
      fullName: asString(json['fullName']),
      email: asString(json['email']),
      phone: asStringOrNull(json['phone']),
      profileImage: asStringOrNull(json['profileImage']),
      roleName: asString(role['name'] ?? json['roleName']),
      customerId: asIntOrNull(json['customerId']),
      customerCode: asStringOrNull(json['customerCode']),
      isActive: asBool(json['isActive'], true),
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'fullName': fullName,
        'email': email,
        'phone': phone,
        'profileImage': profileImage,
        'roleName': roleName,
        'customerId': customerId,
        'customerCode': customerCode,
        'isActive': isActive,
      };

  AppUser copyWith({String? fullName, String? phone, String? profileImage, bool? isActive}) => AppUser(
        id: id,
        fullName: fullName ?? this.fullName,
        email: email,
        phone: phone ?? this.phone,
        profileImage: profileImage ?? this.profileImage,
        roleName: roleName,
        customerId: customerId,
        customerCode: customerCode,
        isActive: isActive ?? this.isActive,
      );
}
