import 'package:flutter/foundation.dart';

// ==================== مخزن حالة المستخدم الموحد ====================

class TravoraUser {
  static String id = '';
  static String name = '';
  static String email = '';
  static String phone = '';
  static String avatarUrl = '';
  static String role = 'traveler';
  static String membershipTier = '';
  static bool isLoggedIn = false;

  static bool get hasPremiumMembership {
    final tier = membershipTier.trim().toLowerCase();
    return tier.isNotEmpty && tier != 'standard' && tier != 'free';
  }

  static int bookings = 0;
  static int savedPlaces = 0;
  static int trips = 0;

  /// يرسل إشعاراً فورياً لكل الشاشات عند تحديث حالة الدخول أو بيانات الحساب
  static final ValueNotifier<int> version = ValueNotifier<int>(0);

  static void notifyListeners() {
    version.value = version.value + 1;
  }

  static void applyFromJson(Map<String, dynamic> json) {
    id = (json['id'] ?? '').toString();
    name = (json['fullName'] ?? json['name'] ?? json['display_name'] ?? '')
        .toString()
        .trim();
    email = (json['email'] ?? '').toString().trim();
    phone = (json['phone'] ?? json['phoneNumber'] ?? json['phone_e164'] ?? '')
        .toString()
        .trim();
    avatarUrl = (json['avatarUrl'] ?? json['avatar_url'] ?? '').toString();
    role = (json['role'] ?? 'traveler').toString();
    membershipTier = (json['membershipTier'] ??
            json['membership_tier'] ??
            (json['isPremium'] == true ? 'premium' : ''))
        .toString()
        .trim();
    isLoggedIn = id.isNotEmpty || email.isNotEmpty;
    notifyListeners();
  }

  static void clear() {
    id = '';
    name = '';
    email = '';
    phone = '';
    avatarUrl = '';
    role = 'traveler';
    membershipTier = '';
    isLoggedIn = false;
    bookings = 0;
    savedPlaces = 0;
    trips = 0;
    notifyListeners();
  }
}
