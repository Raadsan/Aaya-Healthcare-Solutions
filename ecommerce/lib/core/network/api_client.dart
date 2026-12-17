import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';
import 'package:image_picker/image_picker.dart';

import '../constants/app_config.dart';
import '../error/api_exception.dart';
import '../storage/local_storage.dart';

/// The backend wraps every answer as `{ success, message, data, meta? }`.
class ApiResponse {
  ApiResponse({required this.data, this.meta, this.message = ''});

  final dynamic data;
  final Map<String, dynamic>? meta;
  final String message;

  List<dynamic> get list => data is List ? data as List : const [];
  Map<String, dynamic> get map => data is Map ? Map<String, dynamic>.from(data as Map) : const {};
}

/// A file to upload with a multipart request.
class UploadFile {
  UploadFile(this.field, this.file);
  final String field;
  final XFile file;
}

class ApiClient {
  ApiClient._();
  static final ApiClient instance = ApiClient._();

  static const _timeout = Duration(seconds: 30);
  static const _payTimeout = Duration(seconds: 90);

  /// Called on any 401 so the app can drop the session.
  void Function()? onUnauthorized;

  Map<String, String> _headers({bool json = true}) {
    final token = LocalStorage.token;
    return {
      'Accept': 'application/json',
      if (json) 'Content-Type': 'application/json',
      if (token != null && token.isNotEmpty) 'Authorization': 'Bearer $token',
    };
  }

  Uri _uri(String path, [Map<String, dynamic>? query]) {
    final clean = <String, String>{};
    query?.forEach((key, value) {
      if (value != null && value.toString().isNotEmpty) clean[key] = value.toString();
    });
    return Uri.parse('${AppConfig.apiUrl}$path').replace(queryParameters: clean.isEmpty ? null : clean);
  }

  Future<ApiResponse> get(String path, {Map<String, dynamic>? query}) =>
      _send(() => http.get(_uri(path, query), headers: _headers()));

  Future<ApiResponse> post(String path, {Object? body}) =>
      _send(() => http.post(_uri(path), headers: _headers(), body: jsonEncode(body ?? {})),
          timeout: path.contains('/orders') || path.contains('/payments') ? _payTimeout : _timeout);

  Future<ApiResponse> put(String path, {Object? body}) =>
      _send(() => http.put(_uri(path), headers: _headers(), body: jsonEncode(body ?? {})));

  Future<ApiResponse> delete(String path) =>
      _send(() => http.delete(_uri(path), headers: _headers()));

  /// Multipart request for endpoints that accept images.
  Future<ApiResponse> multipart(
    String method,
    String path, {
    Map<String, String> fields = const {},
    List<UploadFile> files = const [],
  }) {
    return _send(() async {
      final request = http.MultipartRequest(method, _uri(path))
        ..headers.addAll(_headers(json: false))
        ..fields.addAll(fields);
      for (final upload in files) {
        final bytes = await upload.file.readAsBytes();
        request.files.add(http.MultipartFile.fromBytes(
          upload.field,
          bytes,
          filename: upload.file.name,
          // The server only accepts image/* mime types.
          contentType: MediaType.parse(_mimeFor(upload.file)),
        ));
      }
      final streamed = await request.send();
      return http.Response.fromStream(streamed);
    });
  }

  String _mimeFor(XFile file) {
    final mime = file.mimeType;
    if (mime != null && mime.startsWith('image/')) return mime;
    final name = file.name.toLowerCase();
    if (name.endsWith('.png')) return 'image/png';
    if (name.endsWith('.webp')) return 'image/webp';
    if (name.endsWith('.gif')) return 'image/gif';
    if (name.endsWith('.heic')) return 'image/heic';
    return 'image/jpeg';
  }

  Future<ApiResponse> _send(Future<http.Response> Function() request, {Duration timeout = _timeout}) async {
    http.Response response;
    try {
      response = await request().timeout(timeout);
    } on TimeoutException {
      throw ApiException('Server-ku wuu daahay. Fadlan mar kale isku day.');
    } catch (_) {
      throw ApiException('Lama gaari karo server-ka. Hubi internet-kaaga.');
    }

    dynamic decoded;
    try {
      decoded = response.body.isEmpty ? {} : jsonDecode(response.body);
    } catch (_) {
      throw ApiException('Jawaab aan la filayn ayaa ka timid server-ka', statusCode: response.statusCode);
    }

    final body = decoded is Map ? Map<String, dynamic>.from(decoded) : <String, dynamic>{};
    final ok = response.statusCode >= 200 && response.statusCode < 300 && body['success'] != false;

    if (!ok) {
      if (response.statusCode == 401) onUnauthorized?.call();
      throw ApiException(
        _errorMessage(body) ?? 'Wax baa qaldamay (${response.statusCode})',
        statusCode: response.statusCode,
        errors: body['errors'],
      );
    }

    return ApiResponse(
      data: body['data'],
      meta: body['meta'] is Map ? Map<String, dynamic>.from(body['meta']) : null,
      message: body['message']?.toString() ?? '',
    );
  }

  String? _errorMessage(Map<String, dynamic> body) {
    // Validation errors arrive as a list of { path, message }; show the first one.
    final errors = body['errors'];
    if (errors is List && errors.isNotEmpty) {
      final first = errors.first;
      if (first is Map && first['message'] != null) return first['message'].toString();
    }
    return body['message']?.toString();
  }
}
