import 'package:flutter/material.dart';
import 'package:my_app/features/home/widgets/home_header.dart';

class HomeHeroSection extends StatelessWidget {
  final int unreadNotifications;
  final bool isCompact;
  final VoidCallback onSearchTap;
  final VoidCallback onNotificationsTap;
  final VoidCallback onProfileTap;

  const HomeHeroSection({
    super.key,
    required this.unreadNotifications,
    required this.onSearchTap,
    required this.onNotificationsTap,
    required this.onProfileTap,
    this.isCompact = false,
  });

  @override
  Widget build(BuildContext context) {
    final double heroHeight = isCompact ? 278 : 318;

    return SizedBox(
      height: heroHeight,
      width: double.infinity,
      child: Stack(
        fit: StackFit.expand,
        children: [
          // الصورة السياحية الأصلية (WebP)
          Image.asset(
            'assets/images/travora_login_hero.webp',
            fit: BoxFit.cover,
            alignment: const Alignment(0.0, 0.35),
            filterQuality: FilterQuality.high,
            errorBuilder: (_, __, ___) => Container(
              color: const Color(0xFFD6ECFF),
            ),
          ),

          // تدرج سماوي ناعم علوي لقراءة واضحة للهيدر والعنوان
          const DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [
                  Color(0xEBF0F8FF),
                  Color(0xC2EBF6FF),
                  Color(0x33EBF6FF),
                  Color(0x00EBF6FF),
                ],
                stops: [0.0, 0.36, 0.62, 0.85],
              ),
            ),
          ),

          // تدرج سفلي ناعم يدمج حافة البانر مع الخلفية الضبابية
          const Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            height: 46,
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    Color(0x00F1F7FF),
                    Color(0xCCF1F7FF),
                    TravoraHomeColors.background,
                  ],
                ),
              ),
            ),
          ),

          // الهيدر + العنوان الترحيبي
          SafeArea(
            bottom: false,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                HomeHeader(
                  unreadNotifications: unreadNotifications,
                  onSearchTap: onSearchTap,
                  onNotificationsTap: onNotificationsTap,
                  onProfileTap: onProfileTap,
                ),
                SizedBox(height: isCompact ? 6 : 12),
                Text(
                  'رحلتك تبدأ من هنا',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: isCompact ? 23 : 26,
                    fontWeight: FontWeight.w900,
                    color: TravoraHomeColors.deepNavy,
                    height: 1.2,
                    shadows: const [
                      Shadow(
                        color: Color(0xAAFFFFFF),
                        blurRadius: 10,
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  'اكتشف العالم .. بطريقة أسهل وأجمل',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: isCompact ? 12.5 : 13.5,
                    fontWeight: FontWeight.w700,
                    color: TravoraHomeColors.text,
                    shadows: const [
                      Shadow(
                        color: Color(0xBBFFFFFF),
                        blurRadius: 8,
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
