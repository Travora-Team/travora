import 'package:flutter/material.dart';
import 'package:my_app/core/widgets/travora_brand_logo.dart';
import 'package:my_app/features/auth/widgets/login_background.dart';

class LoginHeader extends StatelessWidget {
  final bool isCompact;
  final VoidCallback? onLogoTap;
  final String title;
  final String subtitle;

  const LoginHeader({
    super.key,
    this.isCompact = false,
    this.onLogoTap,
    this.title = 'مرحباً بك في ترافورا',
    this.subtitle = 'اكتشف العالم .. بطريقة أسهل وأجمل',
  });

  @override
  Widget build(BuildContext context) {
    final double heroHeight = isCompact ? 248 : 300;

    return SizedBox(
      height: heroHeight,
      width: double.infinity,
      child: Stack(
        fit: StackFit.expand,
        children: [
          // 1. الصورة السياحية الأصلية بصيغة WebP الخفيفة
          Image.asset(
            'assets/images/travora_login_hero.webp',
            fit: BoxFit.cover,
            alignment: const Alignment(0.0, 0.35),
            filterQuality: FilterQuality.high,
            errorBuilder: (_, __, ___) => Container(
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    Color(0xFFBCE3FF),
                    Color(0xFFEAF5FF),
                  ],
                ),
              ),
            ),
          ),

          // 2. تدرج سماوي ناعم في الأعلى لضمان وضوح الشعار والنص الترحيبي
          const DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [
                  Color(0xF5E7F5FF),
                  Color(0xD6EBF6FF),
                  Color(0x66EBF6FF),
                  Color(0x00EBF6FF),
                ],
                stops: [0.0, 0.38, 0.62, 0.84],
              ),
            ),
          ),

          // 3. لمسة الموجة الزرقاء السماوية في أسفل البانر
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            height: 54,
            child: IgnorePointer(
              child: CustomPaint(
                painter: _HeroWaveAccentPainter(),
              ),
            ),
          ),

          // 4. شعار Travora الرسمي + العنوان الترحيبي والوصف
          SafeArea(
            bottom: false,
            child: Padding(
              padding: EdgeInsets.only(
                top: isCompact ? 8 : 14,
                left: 20,
                right: 20,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Semantics(
                    button: true,
                    label: 'العودة إلى الصفحة الرئيسية',
                    child: Material(
                      color: Colors.transparent,
                      child: InkWell(
                        onTap: onLogoTap,
                        borderRadius: BorderRadius.circular(18),
                        child: const Padding(
                          padding: EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 4,
                          ),
                          child: TravoraBrandLogo(),
                        ),
                      ),
                    ),
                  ),
                  SizedBox(height: isCompact ? 10 : 14),
                  Text(
                    title,
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: isCompact ? 22 : 25,
                      fontWeight: FontWeight.w800,
                      color: TravoraLoginColors.deepNavy,
                      height: 1.25,
                      shadows: const [
                        Shadow(
                          color: Color(0x88FFFFFF),
                          blurRadius: 8,
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    subtitle,
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: isCompact ? 12.5 : 13.5,
                      fontWeight: FontWeight.w600,
                      color: const Color(0xFF1D437B),
                      shadows: const [
                        Shadow(
                          color: Color(0x99FFFFFF),
                          blurRadius: 6,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _HeroWaveAccentPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final accentWave = Path()
      ..moveTo(0, size.height)
      ..lineTo(0, size.height * 0.72)
      ..quadraticBezierTo(
        size.width * 0.52,
        size.height * 0.60,
        size.width,
        size.height * 0.08,
      )
      ..lineTo(size.width, size.height)
      ..close();

    final accentPaint = Paint()
      ..shader = const LinearGradient(
        begin: Alignment.centerLeft,
        end: Alignment.centerRight,
        colors: [
          Color(0x008ED8FF),
          Color(0x997ED2FF),
          Color(0xCC5BC4FF),
        ],
      ).createShader(Offset.zero & size);
    canvas.drawPath(accentWave, accentPaint);

    final bottomFade = Path()
      ..moveTo(0, size.height)
      ..lineTo(0, size.height * 0.78)
      ..quadraticBezierTo(
        size.width * 0.5,
        size.height * 0.45,
        size.width,
        size.height * 0.76,
      )
      ..lineTo(size.width, size.height)
      ..close();

    canvas.drawPath(
      bottomFade,
      Paint()..color = TravoraLoginColors.background,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
