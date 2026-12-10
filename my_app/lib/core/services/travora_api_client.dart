import 'dart:async';
import 'dart:convert';
import 'dart:math';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class TravoraApiException implements Exception {
  final String message;
  final int? statusCode;
  final String code;

  const TravoraApiException(
    this.message, {
    this.statusCode,
    this.code = 'API_ERROR',
  });

  @override
  String toString() => message;
}

class TravoraApiClient {
  TravoraApiClient._();

  static const String _cookieStorageKey = 'travora_session_cookie';
  static const String _visitorStorageKey = 'travora_visitor_id';
  static const String _envBaseUrl = String.fromEnvironment('API_BASE_URL');

  static final http.Client _client = http.Client();
  static String? _sessionCookie;
  static String? _visitorId;
  static bool _initialized = false;

  static String get baseUrl {
    if (_envBaseUrl.isNotEmpty) {
      return _envBaseUrl.endsWith('/')
          ? _envBaseUrl.substring(0, _envBaseUrl.length - 1)
          : _envBaseUrl;
    }
    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
      return 'http://10.0.2.2:3000';
    }
    return 'http://127.0.0.1:3000';
  }

  static Future<void> init() async {
    if (_initialized) return;
    final prefs = await SharedPreferences.getInstance();
    _sessionCookie = prefs.getString(_cookieStorageKey);
    _visitorId = prefs.getString(_visitorStorageKey);
    if (_visitorId == null || _visitorId!.isEmpty) {
      final rand = Random.secure();
      final hex = List.generate(
        12,
        (_) => rand.nextInt(16).toRadixString(16),
      ).join();
      _visitorId = 'trv_mob_$hex';
      await prefs.setString(_visitorStorageKey, _visitorId!);
    }
    _initialized = true;
  }

  static Future<String> getVisitorId() async {
    await init();
    return _visitorId!;
  }

  static Future<bool> hasStoredSession() async {
    await init();
    return _sessionCookie != null && _sessionCookie!.isNotEmpty;
  }

  static Future<void> setRememberSession(bool remember) async {
    final prefs = await SharedPreferences.getInstance();
    if (!remember) {
      await prefs.remove(_cookieStorageKey);
    } else if (_sessionCookie != null && _sessionCookie!.isNotEmpty) {
      await prefs.setString(_cookieStorageKey, _sessionCookie!);
    }
  }

  static Future<void> clearSessionCookie() async {
    _sessionCookie = null;
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_cookieStorageKey);
  }

  static Future<void> _captureSetCookie(Map<String, String> headers) async {
    final raw = headers['set-cookie'];
    if (raw == null || raw.isEmpty) return;

    // Extract the primary cookie pair (e.g. travora_session=...)
    final firstPart = raw.split(';').first.trim();
    if (!firstPart.contains('=')) return;

    final eqIndex = firstPart.indexOf('=');
    final cookieValue = firstPart.substring(eqIndex + 1).trim();
    final prefs = await SharedPreferences.getInstance();

    if (cookieValue.isEmpty || raw.toLowerCase().contains('max-age=0')) {
      _sessionCookie = null;
      await prefs.remove(_cookieStorageKey);
      return;
    }

    _sessionCookie = firstPart;
    await prefs.setString(_cookieStorageKey, firstPart);
  }

  static Map<String, String> _buildHeaders({bool hasBody = false}) {
    final headers = <String, String>{
      'Accept': 'application/json',
      'User-Agent': _deviceUserAgent(),
    };
    if (hasBody) {
      headers['Content-Type'] = 'application/json';
    }
    if (!kIsWeb && _sessionCookie != null && _sessionCookie!.isNotEmpty) {
      headers['Cookie'] = _sessionCookie!;
    }
    return headers;
  }

  static String _deviceUserAgent() {
    if (kIsWeb) return 'TravoraFlutter/1.0 (Web)';
    switch (defaultTargetPlatform) {
      case TargetPlatform.iOS:
        return 'TravoraFlutter/1.0 (iPhone; iOS)';
      case TargetPlatform.android:
        return 'TravoraFlutter/1.0 (Android)';
      case TargetPlatform.macOS:
        return 'TravoraFlutter/1.0 (Macintosh; Mac OS X)';
      case TargetPlatform.windows:
        return 'TravoraFlutter/1.0 (Windows)';
      case TargetPlatform.linux:
        return 'TravoraFlutter/1.0 (Linux)';
      default:
        return 'TravoraFlutter/1.0';
    }
  }

  static Future<Map<String, dynamic>> request(
    String path, {
    String method = 'GET',
    Map<String, dynamic>? body,
  }) async {
    await init();
    final uri = Uri.parse('$baseUrl$path');
    final hasBody = body != null;
    final headers = _buildHeaders(hasBody: hasBody);

    http.Response response;
    try {
      final encoded = hasBody ? jsonEncode(body) : null;
      switch (method.toUpperCase()) {
        case 'POST':
          response = await _client
              .post(uri, headers: headers, body: encoded)
              .timeout(const Duration(seconds: 15));
          break;
        case 'PATCH':
          response = await _client
              .patch(uri, headers: headers, body: encoded)
              .timeout(const Duration(seconds: 15));
          break;
        case 'PUT':
          response = await _client
              .put(uri, headers: headers, body: encoded)
              .timeout(const Duration(seconds: 15));
          break;
        case 'DELETE':
          response = await _client
              .delete(uri, headers: headers, body: encoded)
              .timeout(const Duration(seconds: 15));
          break;
        default:
          response = await _client
              .get(uri, headers: headers)
              .timeout(const Duration(seconds: 15));
      }
    } on TimeoutException {
      throw const TravoraApiException(
        'انتهت مهلة الاتصال بالخادم، يرجى المحاولة مرة أخرى.',
        code: 'TIMEOUT',
      );
    } catch (_) {
      throw const TravoraApiException(
        'تعذر الاتصال بخادم Travora. تأكد من تشغيل الباك-إند واتصال الشبكة.',
        code: 'NETWORK_ERROR',
      );
    }

    await _captureSetCookie(response.headers);

    if (response.statusCode == 204 || response.body.isEmpty) {
      return <String, dynamic>{};
    }

    Map<String, dynamic> decoded = <String, dynamic>{};
    try {
      final parsed = jsonDecode(utf8.decode(response.bodyBytes));
      if (parsed is Map<String, dynamic>) {
        decoded = parsed;
      }
    } catch (_) {
      decoded = <String, dynamic>{};
    }

    if (response.statusCode < 200 || response.statusCode >= 300) {
      final errObj = decoded['error'];
      String message = 'حدث خطأ أثناء تنفيذ الطلب، يرجى المحاولة لاحقاً.';
      String code = 'API_ERROR';

      if (errObj is Map<String, dynamic>) {
        code = (errObj['code'] ?? code).toString();
        final details = errObj['details'];
        if (details is Map && details.isNotEmpty) {
          message = details.values.map((e) => e.toString()).join(' • ');
        } else if (errObj['message'] != null) {
          message = errObj['message'].toString();
        }
      } else if (decoded['message'] != null) {
        message = decoded['message'].toString();
      }

      throw TravoraApiException(
        message,
        statusCode: response.statusCode,
        code: code,
      );
    }

    return decoded;
  }

  static Future<Map<String, dynamic>> get(String path) =>
      request(path, method: 'GET');

  static Future<Map<String, dynamic>> post(
    String path, [
    Map<String, dynamic>? body,
  ]) =>
      request(path, method: 'POST', body: body ?? const <String, dynamic>{});

  static Future<Map<String, dynamic>> patch(
    String path, [
    Map<String, dynamic>? body,
  ]) =>
      request(path, method: 'PATCH', body: body ?? const <String, dynamic>{});

  static Future<Map<String, dynamic>> delete(String path) =>
      request(path, method: 'DELETE');
}
