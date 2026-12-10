import 'dart:math' as math;
import 'dart:ui';

import 'package:flutter/material.dart';

/// خلفية ضبابية متعددة الطبقات بأسلوب Atmospheric Fog
/// قابلة لإعادة الاستخدام في شاشة تسجيل الدخول والتسجيل والرئيسية.
class TravoraAtmosphericBackground extends StatefulWidget {
  final Widget child;

  const TravoraAtmosphericBackground({
    super.key,
    required this.child,
  });

  @override
  State<TravoraAtmosphericBackground> createState() =>
      _TravoraAtmosphericBackgroundState();
}

class _TravoraAtmosphericBackgroundState
    extends State<TravoraAtmosphericBackground>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 11),
    );
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    if (reduceMotion) {
      _controller.stop();
    } else if (!_controller.isAnimating) {
      _controller.repeat(reverse: true);
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final reduceMotion = MediaQuery.disableAnimationsOf(context);

    return Stack(
      fit: StackFit.expand,
      children: [
        // الطبقة 1: التدرج الجوي الأساسي (سماوي فاتح -> أبيض ضبابي -> أزرق ثلجي ناعم)
        const DecoratedBox(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              colors: [
                Color(0xFFD6ECFF),
                Color(0xFFEAF5FF),
                Color(0xFFF4F9FF),
                Color(0xFFEBF5FF),
              ],
              stops: [0.0, 0.34, 0.68, 1.0],
            ),
          ),
        ),

        // الطبقة 2: نسيج الضباب الحريري المرفق بشفافية ناعمة وبلور عضوي
        IgnorePointer(
          child: Opacity(
            opacity: 0.42,
            child: ImageFiltered(
              imageFilter: ImageFilter.blur(sigmaX: 10, sigmaY: 10),
              child: Image.asset(
                'assets/images/travora_fog_mist.webp',
                fit: BoxFit.cover,
                alignment: Alignment.topCenter,
                errorBuilder: (_, __, ___) => const SizedBox.shrink(),
              ),
            ),
          ),
        ),

        // الطبقة 3: نسيج التموجات الضبابية البيضاء في النصف السفلي لعمق Volumetric Haze
        Positioned.fill(
          child: IgnorePointer(
            child: Align(
              alignment: Alignment.bottomCenter,
              child: FractionallySizedBox(
                heightFactor: 0.62,
                widthFactor: 1.0,
                child: Opacity(
                  opacity: 0.48,
                  child: ImageFiltered(
                    imageFilter: ImageFilter.blur(sigmaX: 6, sigmaY: 6),
                    child: Image.asset(
                      'assets/images/travora_fog_silk.webp',
                      fit: BoxFit.cover,
                      alignment: Alignment.bottomCenter,
                      errorBuilder: (_, __, ___) => const SizedBox.shrink(),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),

        // الطبقة 4: انتشار ضوئي شعاعي (Radial Light Diffusion) + ضباب أبيض عضوي متحرك بهدوء
        IgnorePointer(
          child: AnimatedBuilder(
            animation: _controller,
            builder: (context, _) {
              final t = reduceMotion
                  ? 0.5
                  : Curves.easeInOutSine.transform(_controller.value);
              final driftX = math.sin(t * math.pi) * 18;
              final driftY = math.cos(t * math.pi) * 10;

              return Stack(
                fit: StackFit.expand,
                children: [
                  // هالة ضوئية بيضاء ناعمة حول منطقة الانتقال بين البانر والبطاقة
                  Transform.translate(
                    offset: Offset(driftX, driftY),
                    child: ImageFiltered(
                      imageFilter: ImageFilter.blur(sigmaX: 48, sigmaY: 48),
                      child: const DecoratedBox(
                        decoration: BoxDecoration(
                          gradient: RadialGradient(
                            center: Alignment(0.0, -0.18),
                            radius: 0.95,
                            colors: [
                              Color(0xD9FFFFFF),
                              Color(0x88EBF7FF),
                              Color(0x00EBF7FF),
                            ],
                            stops: [0.0, 0.52, 1.0],
                          ),
                        ),
                      ),
                    ),
                  ),

                  // ضباب سماوي باهت متدرج من اليمين والأعلى
                  Transform.translate(
                    offset: Offset(-driftX * 0.7, -driftY * 0.6),
                    child: ImageFiltered(
                      imageFilter: ImageFilter.blur(sigmaX: 56, sigmaY: 56),
                      child: const DecoratedBox(
                        decoration: BoxDecoration(
                          gradient: RadialGradient(
                            center: Alignment(0.75, -0.65),
                            radius: 0.85,
                            colors: [
                              Color(0x6600BCE8),
                              Color(0x2899DCFF),
                              Color(0x0099DCFF),
                            ],
                            stops: [0.0, 0.45, 1.0],
                          ),
                        ),
                      ),
                    ),
                  ),

                  // حجاب ضبابي أبيض ناعم يدمج الجزء السفلي بسلاسة
                  const DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [
                          Color(0x00FFFFFF),
                          Color(0x70FFFFFF),
                          Color(0xB8F5FAFF),
                          Color(0x33D6EEFF),
                        ],
                        stops: [0.22, 0.48, 0.78, 1.0],
                      ),
                    ),
                  ),
                ],
              );
            },
          ),
        ),

        // المحتوى الفعلي فوق طبقات الضباب
        widget.child,
      ],
    );
  }
}
