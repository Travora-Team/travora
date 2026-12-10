import 'package:flutter/material.dart';

/// لوحة ألوان شاشة الإشعارات المعتمدة لهوية Travora
abstract final class NotificationPalette {
  static const Color primaryBlue = Color(0xFF0878E8);
  static const Color skyBlue = Color(0xFF00B9EA);
  static const Color deepNavy = Color(0xFF082F70);
  static const Color lightBlue = Color(0xFFEEF6FF);
  static const Color background = Color(0xFFF5F9FF);
  static const Color surface = Color(0xFFFFFFFF);
  static const Color unreadSurface = Color(0xFFF7FBFF);
  static const Color border = Color(0xFFDCE8FA);
  static const Color unreadBorder = Color(0xFFC0DCFC);
  static const Color secondaryText = Color(0xFF8399BA);
  static const Color subtitleText = Color(0xFF5674A0);
  static const Color unreadIndicator = Color(0xFF168BFF);
  static const Color badgeRed = Color(0xFFEF3A43);

  static const LinearGradient primaryGradient = LinearGradient(
    begin: Alignment.centerRight,
    end: Alignment.centerLeft,
    colors: [skyBlue, primaryBlue],
  );

  static const LinearGradient skyHeaderGradient = LinearGradient(
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
    colors: [
      Color(0xFFCBE7FF),
      Color(0xFFE5F2FF),
      Color(0x00F5F9FF),
    ],
    stops: [0.0, 0.55, 1.0],
  );
}
