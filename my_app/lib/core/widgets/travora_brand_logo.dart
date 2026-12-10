import 'package:flutter/material.dart';

/// شعار Travora الرسمي (الجبل المتدرج + القمة الثلجية + الموجة + الطائرة + Travora / More Than a Destination)
/// مشترك بين الهيدر العلوي وشاشات المصادقة.
class TravoraBrandLogo extends StatelessWidget {
  final bool compact;

  const TravoraBrandLogo({super.key, this.compact = false});

  @override
  Widget build(BuildContext context) {
    final double symbolW = compact ? 42 : 64;
    final double symbolH = compact ? 32 : 48;
    final double titleSize = compact ? 20 : 28;
    final double taglineSize = compact ? 7.8 : 9.5;

    return Directionality(
      textDirection: TextDirection.ltr,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          CustomPaint(
            size: Size(symbolW, symbolH),
            painter: _TravoraLogoSymbolPainter(),
          ),
          SizedBox(width: compact ? 6 : 8),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                'Travora',
                style: TextStyle(
                  fontSize: titleSize,
                  fontWeight: FontWeight.w900,
                  color: const Color(0xFF082F70),
                  letterSpacing: -0.5,
                  height: 1.0,
                ),
              ),
              SizedBox(height: compact ? 2 : 3),
              Text(
                'More Than a Destination',
                style: TextStyle(
                  fontSize: taglineSize,
                  fontWeight: FontWeight.w600,
                  color: const Color(0xFF2C5085),
                  letterSpacing: 0.15,
                  height: 1.0,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _TravoraLogoSymbolPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final sx = size.width / 110;
    final sy = size.height / 82;
    canvas.save();
    canvas.scale(sx, sy);

    final mainMountPaint = Paint()
      ..shader = const LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [Color(0xFF00D2FF), Color(0xFF007BFF)],
      ).createShader(const Rect.fromLTWH(10, 8, 66, 52));

    final mainMount = Path()
      ..moveTo(11, 54)
      ..lineTo(36, 14)
      ..cubicTo(39, 9, 45, 9, 48, 14)
      ..lineTo(74, 56)
      ..cubicTo(61, 52, 49, 44, 35, 44)
      ..cubicTo(25, 44, 17, 48, 11, 54)
      ..close();
    canvas.drawPath(mainMount, mainMountPaint);

    // Snow cap
    final snowPath = Path()
      ..moveTo(42, 22)
      ..lineTo(32, 37)
      ..lineTo(38, 34)
      ..lineTo(42, 38)
      ..lineTo(46, 34)
      ..lineTo(52, 37)
      ..close();
    canvas.drawPath(snowPath, Paint()..color = Colors.white);

    // Sub peak
    final subMountPaint = Paint()
      ..shader = const LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [Color(0xFF00B4FF), Color(0xFF0072E5)],
      ).createShader(const Rect.fromLTWH(58, 30, 36, 32));

    final subMount = Path()
      ..moveTo(59, 42)
      ..cubicTo(63, 34, 71, 33, 76, 39)
      ..lineTo(91, 58)
      ..cubicTo(84, 62, 76, 62, 69, 57)
      ..close();
    canvas.drawPath(subMount, subMountPaint);

    // Flowing wave
    final wavePaint = Paint()
      ..shader = const LinearGradient(
        begin: Alignment.centerLeft,
        end: Alignment.centerRight,
        colors: [Color(0xFF00D2FF), Color(0xFF007BFF), Color(0xFF0052CC)],
      ).createShader(const Rect.fromLTWH(8, 52, 88, 26));

    final wave = Path()
      ..moveTo(9, 65)
      ..cubicTo(18, 52, 35, 51, 50, 58)
      ..cubicTo(65, 65, 78, 69, 93, 61)
      ..cubicTo(83, 78, 62, 79, 45, 71)
      ..cubicTo(31, 64, 20, 66, 13, 73)
      ..cubicTo(10, 75, 7, 69, 9, 65)
      ..close();
    canvas.drawPath(wave, wavePaint);

    // Diagonal airplane
    final plane = Path()
      ..moveTo(89, 10)
      ..cubicTo(91, 8, 94, 11, 92, 13)
      ..lineTo(84, 21)
      ..lineTo(88, 32)
      ..lineTo(84, 34)
      ..lineTo(78, 25)
      ..lineTo(72, 28)
      ..lineTo(73, 33)
      ..lineTo(70, 35)
      ..lineTo(67, 29)
      ..lineTo(61, 26)
      ..lineTo(63, 23)
      ..lineTo(68, 24)
      ..lineTo(71, 18)
      ..lineTo(62, 12)
      ..lineTo(64, 8)
      ..lineTo(75, 12)
      ..close();
    canvas.drawPath(plane, Paint()..color = const Color(0xFF0064C8));

    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
