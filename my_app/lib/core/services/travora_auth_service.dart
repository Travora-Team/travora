import 'package:my_app/core/services/notifications_service.dart';
import 'package:my_app/core/services/travora_api_client.dart';
import 'package:my_app/core/services/travora_user_service.dart';

class TravoraRegisterResult {
  final bool requiresOtp;
  final String userId;
  final String channel;
  final String? devCode;
  final String message;

  const TravoraRegisterResult({
    required this.requiresOtp,
    required this.userId,
    this.channel = 'EMAIL',
    this.devCode,
    this.message = '',
  });
}

class TravoraDeviceSession {
  final String id;
  final String deviceName;
  final String browser;
  final String os;
  final String icon;
  final String lastSeenAt;
  final bool isCurrent;

  const TravoraDeviceSession({
    required this.id,
    required this.deviceName,
    required this.browser,
    required this.os,
    required this.icon,
    required this.lastSeenAt,
    required this.isCurrent,
  });

  factory TravoraDeviceSession.fromJson(Map<String, dynamic> json) {
    return TravoraDeviceSession(
      id: (json['id'] ?? '').toString(),
      deviceName: (json['deviceName'] ?? 'جهاز مسجل').toString(),
      browser: (json['browser'] ?? '').toString(),
      os: (json['os'] ?? '').toString(),
      icon: (json['icon'] ?? '📱').toString(),
      lastSeenAt: (json['lastSeenAt'] ?? '').toString(),
      isCurrent: json['isCurrent'] == true,
    );
  }
}

class TravoraAuthService {
  TravoraAuthService._();

  /// استعادة الجلسة المحفوظة تلقائياً عند فتح التطبيق
  static Future<bool> restoreSession() async {
    await TravoraApiClient.init();
    final hasCookie = await TravoraApiClient.hasStoredSession();
    if (!hasCookie) {
      TravoraUser.clear();
      return false;
    }

    try {
      final res = await TravoraApiClient.get('/api/auth/me');
      final data = res['data'];
      if (data is Map<String, dynamic> &&
          data['user'] is Map<String, dynamic>) {
        TravoraUser.applyFromJson(data['user'] as Map<String, dynamic>);
        await syncTravelerStats();
        return true;
      }
    } catch (_) {
      await TravoraApiClient.clearSessionCookie();
      TravoraUser.clear();
    }
    return false;
  }

  /// مزامنة عدادات الحجوزات والرحلات والمفضلة من الخادم
  static Future<void> syncTravelerStats() async {
    try {
      final visitorId = await TravoraApiClient.getVisitorId();
      final res = await TravoraApiClient.get(
        '/api/traveler/my-trips?visitorId=${Uri.encodeComponent(visitorId)}',
      );
      final data = res['data'];
      if (data is Map<String, dynamic>) {
        final stats = data['stats'];
        if (stats is Map<String, dynamic>) {
          TravoraUser.bookings = (stats['bookingsCount'] as num?)?.toInt() ?? 0;
          TravoraUser.trips = (stats['savedPlansCount'] as num?)?.toInt() ?? 0;
          TravoraUser.savedPlaces =
              (stats['favoritesCount'] as num?)?.toInt() ??
                  (stats['savedReelsCount'] as num?)?.toInt() ??
                  0;
          TravoraUser.notifyListeners();
        }
      }
    } catch (_) {
      // Non-blocking stats refresh
    }
  }

  /// تسجيل الدخول المباشر عبر البريد الإلكتروني أو رقم الهاتف وكلمة المرور
  static Future<void> login({
    required String email,
    required String password,
    bool rememberMe = true,
  }) async {
    final res = await TravoraApiClient.post('/api/auth/login', {
      'email': email.trim().toLowerCase(),
      'password': password,
      'rememberMe': rememberMe,
    });
    await TravoraApiClient.setRememberSession(rememberMe);
    final data = res['data'];
    if (data is Map<String, dynamic> && data['user'] is Map<String, dynamic>) {
      TravoraUser.applyFromJson(data['user'] as Map<String, dynamic>);
      await syncTravelerStats();
      return;
    }
    throw const TravoraApiException(
        'تعذر قراءة بيانات الحساب بعد تسجيل الدخول.');
  }

  /// إنشاء حساب مسافر جديد
  static Future<TravoraRegisterResult> register({
    required String fullName,
    required String email,
    required String password,
    String? phoneNumber,
    String verifyChannel = 'EMAIL',
  }) async {
    final payload = <String, dynamic>{
      'fullName': fullName.trim(),
      'email': email.trim().toLowerCase(),
      'password': password,
      'verifyChannel': verifyChannel,
    };
    final cleanPhone = phoneNumber?.trim() ?? '';
    if (cleanPhone.isNotEmpty) {
      payload['phoneNumber'] = cleanPhone;
    }

    final res = await TravoraApiClient.post('/api/auth/register', payload);

    final verification = res['verification'];
    final userId = (res['userId'] ?? '').toString();

    if (verification is Map<String, dynamic> && userId.isNotEmpty) {
      return TravoraRegisterResult(
        requiresOtp: true,
        userId: userId,
        channel: (verification['channel'] ?? verifyChannel).toString(),
        devCode: verification['devCode']?.toString(),
        message: (res['message'] ?? 'تم إرسال رمز التحقق إلى بريدك الإلكتروني.')
            .toString(),
      );
    }

    final data = res['data'];
    if (data is Map<String, dynamic> && data['user'] is Map<String, dynamic>) {
      TravoraUser.applyFromJson(data['user'] as Map<String, dynamic>);
      await syncTravelerStats();
    }

    return TravoraRegisterResult(
      requiresOtp: false,
      userId: TravoraUser.id,
      message: (res['message'] ?? 'تم إنشاء الحساب بنجاح.').toString(),
    );
  }

  /// تفعيل الحساب برمز التحقق OTP
  static Future<void> verifyRegistrationOtp({
    required String userId,
    required String code,
    String channel = 'EMAIL',
  }) async {
    final res = await TravoraApiClient.post('/api/auth/register/verify-otp', {
      'userId': userId,
      'channel': channel,
      'code': code.trim(),
    });
    final userJson = (res['user'] is Map<String, dynamic>)
        ? res['user'] as Map<String, dynamic>
        : (res['data'] is Map<String, dynamic> &&
                (res['data'] as Map<String, dynamic>)['user']
                    is Map<String, dynamic>)
            ? (res['data'] as Map<String, dynamic>)['user']
                as Map<String, dynamic>
            : null;
    if (userJson != null) {
      TravoraUser.applyFromJson(userJson);
      await syncTravelerStats();
    }
  }

  /// إعادة إرسال رمز التحقق
  static Future<String?> resendOtp({
    required String userId,
    String purpose = 'REGISTER',
    String channel = 'EMAIL',
  }) async {
    final res = await TravoraApiClient.post('/api/auth/otp/resend', {
      'userId': userId,
      'channel': channel,
      'purpose': purpose,
    });
    final verification = res['verification'];
    if (verification is Map<String, dynamic>) {
      return verification['devCode']?.toString();
    }
    return null;
  }

  /// طلب رمز استعادة كلمة المرور
  static Future<Map<String, String?>> forgotPassword({
    required String email,
  }) async {
    final res = await TravoraApiClient.post('/api/auth/forgot-password', {
      'email': email.trim().toLowerCase(),
    });
    return {
      'message': (res['message'] ?? 'تم إرسال رمز الاستعادة.').toString(),
      'devCode': res['devCode']?.toString(),
    };
  }

  /// تعيين كلمة مرور جديدة عبر رمز الاستعادة
  static Future<String> resetPassword({
    required String email,
    required String code,
    required String newPassword,
  }) async {
    final res = await TravoraApiClient.post('/api/auth/reset-password', {
      'email': email.trim().toLowerCase(),
      'code': code.trim(),
      'newPassword': newPassword,
    });
    return (res['message'] ?? 'تم تحديث كلمة المرور بنجاح.').toString();
  }

  /// تحديث بيانات الملف الشخصي والصورة الشخصية
  static Future<void> updateProfile({
    required String fullName,
    String? phone,
    String? avatarUrl,
    bool clearAvatar = false,
  }) async {
    final body = <String, dynamic>{'fullName': fullName.trim()};
    if (phone != null) {
      body['phone'] = phone.trim();
    }
    if (clearAvatar) {
      body['avatarUrl'] = '';
    } else if (avatarUrl != null) {
      body['avatarUrl'] = avatarUrl.trim();
    }
    final res = await TravoraApiClient.patch('/api/traveler/profile', body);
    final data = res['data'];
    if (data is Map<String, dynamic> && data['user'] is Map<String, dynamic>) {
      TravoraUser.applyFromJson(data['user'] as Map<String, dynamic>);
    } else {
      TravoraUser.name = fullName.trim();
      if (phone != null) TravoraUser.phone = phone.trim();
      if (clearAvatar) {
        TravoraUser.avatarUrl = '';
      } else if (avatarUrl != null) {
        TravoraUser.avatarUrl = avatarUrl.trim();
      }
      TravoraUser.notifyListeners();
    }
  }

  /// تغيير كلمة المرور بأمان مع التحقق من الكلمة الحالية
  static Future<String> changePassword({
    required String currentPassword,
    required String newPassword,
    bool revokeOtherSessions = true,
  }) async {
    final res = await TravoraApiClient.post('/api/auth/change-password', {
      'currentPassword': currentPassword,
      'newPassword': newPassword,
      'revokeOtherSessions': revokeOtherSessions,
    });
    return (res['message'] ?? 'تم تغيير كلمة المرور بنجاح.').toString();
  }

  /// جلب الأجهزة المسجلة بالحساب
  static Future<List<TravoraDeviceSession>> listSessions() async {
    final res = await TravoraApiClient.get('/api/auth/sessions');
    final data = res['data'];
    if (data is Map<String, dynamic> && data['sessions'] is List) {
      return (data['sessions'] as List)
          .whereType<Map<String, dynamic>>()
          .map(TravoraDeviceSession.fromJson)
          .toList();
    }
    return const <TravoraDeviceSession>[];
  }

  /// إنهاء جلسة جهاز محدد
  static Future<void> revokeSession(String sessionId) async {
    await TravoraApiClient.delete(
      '/api/auth/sessions/${Uri.encodeComponent(sessionId)}',
    );
  }

  /// تسجيل الخروج من جميع الأجهزة الأخرى
  static Future<int> revokeOtherSessions() async {
    final res = await TravoraApiClient.delete('/api/auth/sessions');
    return (res['revokedCount'] as num?)?.toInt() ?? 0;
  }

  /// تسجيل الخروج وإبطال الجلسة الحالية
  static Future<void> logout() async {
    try {
      await TravoraApiClient.post('/api/auth/logout');
    } catch (_) {
      // Clear local session even if server is offline
    } finally {
      await TravoraApiClient.clearSessionCookie();
      TravoraNotifications.items.value = const [];
      TravoraUser.clear();
    }
  }
}
