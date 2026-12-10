import 'package:flutter/material.dart';

/// ألوان هوية Travora الرسمية لشاشة تسجيل الدخول
class TravoraLoginColors {
  const TravoraLoginColors._();

  static const Color primary = Color(0xFF0064C8);
  static const Color secondary = Color(0xFF00BCE8);
  static const Color deepNavy = Color(0xFF082F70);
  static const Color background = Color(0xFFF2F8FF);
  static const Color surface = Color(0xFFFFFFFF);
  static const Color border = Color(0xFFDCE7F8);
  static const Color mutedText = Color(0xFF5D769B);
  static const Color fieldFill = Color(0xFFF7FAFF);
  static const Color pillSurface = Color(0xFFEEF5FF);
}

class LoginBackground extends StatelessWidget {
  final Widget child;

  const LoginBackground({super.key, required this.child});

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [
            Color(0xFFDDF0FF),
            TravoraLoginColors.background,
            Color(0xFFF7FBFF),
          ],
          stops: [0.0, 0.45, 1.0],
        ),
      ),
      child: child,
    );
  }
}
