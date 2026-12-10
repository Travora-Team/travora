import 'package:flutter/material.dart';

/// زخرفة سفلية غير تفاعلية خلف المحتوى (Silhouette معالم + موجات زرقاء + طائرة)
class LoginFooterDecoration extends StatelessWidget {
  const LoginFooterDecoration({super.key});

  @override
  Widget build(BuildContext context) {
    return IgnorePointer(
      child: SizedBox(
        height: 112,
        width: double.infinity,
        child: CustomPaint(
          painter: _FooterSkylinePainter(),
        ),
      ),
    );
  }
}

class _FooterSkylinePainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;

    // 1. موجة خلفية فاتحة جداً
    final backWave = Path()
      ..moveTo(0, h)
      ..lineTo(0, h * 0.56)
      ..quadraticBezierTo(w * 0.28, h * 0.34, w * 0.58, h * 0.62)
      ..quadraticBezierTo(w * 0.84, h * 0.84, w, h * 0.36)
      ..lineTo(w, h)
      ..close();
    canvas.drawPath(
      backWave,
      Paint()..color = const Color(0x66B4DCFA),
    );

    // 2. Silhouette ناعم لمعالم (أهرامات + قباب ومآذن) في المنتصف
    final skylinePaint = Paint()..color = const Color(0x88A7D3F7);
    final cx = w * 0.5;
    final baseY = h * 0.86;

    // أهرامات ناعمة يسار المنتصف
    final p1 = Path()
      ..moveTo(cx - 108, baseY)
      ..lineTo(cx - 78, baseY - 34)
      ..lineTo(cx - 48, baseY)
      ..close();
    canvas.drawPath(p1, skylinePaint);

    final p2 = Path()
      ..moveTo(cx - 72, baseY)
      ..lineTo(cx - 46, baseY - 24)
      ..lineTo(cx - 20, baseY)
      ..close();
    canvas.drawPath(p2, skylinePaint);

    // قبة مركزية
    canvas.drawArc(
      Rect.fromCenter(
          center: Offset(cx + 8, baseY - 12), width: 46, height: 42),
      3.14159,
      3.14159,
      true,
      skylinePaint,
    );
    canvas.drawRect(
      Rect.fromLTWH(cx - 20, baseY - 16, 56, 18),
      skylinePaint,
    );

    // مآذن رشيقة
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(cx - 26, baseY - 46, 5, 46),
        const Radius.circular(2.5),
      ),
      skylinePaint,
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(cx + 38, baseY - 44, 5, 44),
        const Radius.circular(2.5),
      ),
      skylinePaint,
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(cx + 58, baseY - 30, 14, 30),
        const Radius.circular(3),
      ),
      skylinePaint,
    );

    // 3. مسار طيران وطائرة صغيرة يمين المنتصف
    final trailPaint = Paint()
      ..color = const Color(0x998BC5F5)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.4
      ..strokeCap = StrokeCap.round;
    final trail = Path()
      ..moveTo(cx + 68, baseY - 26)
      ..quadraticBezierTo(cx + 102, baseY - 32, cx + 128, baseY - 44);
    canvas.drawPath(trail, trailPaint);

    final plane = Path()
      ..moveTo(cx + 138, baseY - 48)
      ..lineTo(cx + 124, baseY - 46)
      ..lineTo(cx + 128, baseY - 42)
      ..lineTo(cx + 123, baseY - 37)
      ..lineTo(cx + 131, baseY - 41)
      ..close();
    canvas.drawPath(plane, Paint()..color = const Color(0xBB72B8F2));

    // 4. موجة أمامية متدرجة ناعمة في أسفل الشاشة
    final frontWave = Path()
      ..moveTo(0, h)
      ..lineTo(0, h * 0.84)
      ..quadraticBezierTo(w * 0.35, h * 0.62, w * 0.70, h * 0.78)
      ..quadraticBezierTo(w * 0.88, h * 0.86, w, h * 0.66)
      ..lineTo(w, h)
      ..close();

    final frontPaint = Paint()
      ..shader = const LinearGradient(
        begin: Alignment.centerLeft,
        end: Alignment.centerRight,
        colors: [
          Color(0xB39ED4FB),
          Color(0xCC6EC0F8),
          Color(0xB38FD0FA),
        ],
      ).createShader(Offset.zero & size);
    canvas.drawPath(frontWave, frontPaint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
