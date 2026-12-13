/// Error raised when the server or the network refuses a request.
class ApiException implements Exception {
  ApiException(this.message, {this.statusCode, this.errors});

  final String message;
  final int? statusCode;
  final dynamic errors;

  bool get isUnauthorized => statusCode == 401;

  @override
  String toString() => message;
}
