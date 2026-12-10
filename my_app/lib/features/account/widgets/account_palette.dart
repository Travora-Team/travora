import 'package:flutter/material.dart';

/// لوحة الألوان الموحدة لشاشة حسابي وبقية شاشات المسافر في Travora
abstract final class AccountPalette {
  static const Color primaryBlue = Color(0xFF0878E8);
  static const Color skyBlue = Color(0xFF00B9EA);
  static const Color deepNavy = Color(0xFF082F70);
  static const Color background = Color(0xFFEEF5FF);
  static const Color surface = Color(0xFFFFFFFF);
  static const Color lightBlue = Color(0xFFEEF6FF);
  static const Color border = Color(0xFFD9E7FA);
  static const Color secondaryText = Color(0xFF8399BA);
  static const Color subtitleText = Color(0xFF5674A0);
  static const Color danger = Color(0xFFE53945);
  static const Color dangerSurface = Color(0xFFFFF5F6);
  static const Color dangerBorder = Color(0xFFF3BCC2);
  static const Color successGreen = Color(0xFF1B8A5A);

  static const LinearGradient skyHeaderGradient = LinearGradient(
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
    colors: [
      Color(0xFFC7E5FF),
      Color(0xFFE4F2FF),
      Color(0x00EEF5FF),
    ],
    stops: [0.0, 0.58, 1.0],
  );

  static const LinearGradient primaryGradient = LinearGradient(
    begin: Alignment.centerRight,
    end: Alignment.centerLeft,
    colors: [skyBlue, primaryBlue],
  );
}
