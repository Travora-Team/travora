import 'dart:math' as math;
import 'dart:ui';

import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

/// عناصر SVG عائمة خفيفة وموزعة بعناية خلف المحتوى (لا تتداخل مع الحقول أو الأزرار)
/// تحترم إعدادات Reduce Motion وتستخدم flutter_svg لملفات SVG الحقيقية.
class TravoraFloatingElements extends StatefulWidget {
  const TravoraFloatingElements({super.key});

  @override
  State<TravoraFloatingElements> createState() =>
      _TravoraFloatingElementsState();
}

class _TravoraFloatingElementsState extends State<TravoraFloatingElements>
    with TickerProviderStateMixin {
  late final AnimationController _slowDriftController;
  late final AnimationController _floatController;

  @override
  void initState() {
    super.initState();
    _slowDriftController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 12),
    );
    _floatController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 7),
    );
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    if (reduceMotion) {
      _slowDriftController.stop();
      _floatController.stop();
    } else {
      if (!_slowDriftController.isAnimating) {
        _slowDriftController.repeat(reverse: true);
      }
      if (!_floatController.isAnimating) {
        _floatController.repeat(reverse: true);
      }
    }
  }

  @override
  void dispose() {
    _slowDriftController.dispose();
    _floatController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final reduceMotion = MediaQuery.disableAnimationsOf(context);

    return IgnorePointer(
      child: AnimatedBuilder(
        animation: Listenable.merge([_slowDriftController, _floatController]),
        builder: (context, _) {
          final slowT = reduceMotion
              ? 0.0
              : Curves.easeInOutSine.transform(_slowDriftController.value);
          final floatT = reduceMotion
              ? 0.0
              : Curves.easeInOut.transform(_floatController.value);

          final cloudDrift = (slowT - 0.5) * 18;
          final planeFloatY = math.sin(floatT * math.pi) * 6;
          final geoFloatY = math.cos(floatT * math.pi) * 5;

          return Stack(
            fit: StackFit.expand,
            children: [
              // 1. سحابة بيضاء شفافة أعلى اليسار مع بلور خفيف
              Positioned(
                top: 44,
                left: -24 + cloudDrift,
                child: Opacity(
                  opacity: 0.22,
                  child: ImageFiltered(
                    imageFilter: ImageFilter.blur(sigmaX: 2.2, sigmaY: 2.2),
                    child: SvgPicture.asset(
                      'assets/svg/floating_cloud.svg',
                      width: 132,
                    ),
                  ),
                ),
              ),

              // 2. سحابة بيضاء أصغر أعلى اليمين
              Positioned(
                top: 96,
                right: -18 - (cloudDrift * 0.7),
                child: Opacity(
                  opacity: 0.18,
                  child: ImageFiltered(
                    imageFilter: ImageFilter.blur(sigmaX: 1.8, sigmaY: 1.8),
                    child: SvgPicture.asset(
                      'assets/svg/floating_cloud.svg',
                      width: 102,
                    ),
                  ),
                ),
              ),

              // 3. خط منحني سماوي ناعم على الحافة اليسرى
              Positioned(
                top: 320,
                left: -50,
                child: Transform.translate(
                  offset: Offset(0, geoFloatY * 0.8),
                  child: Opacity(
                    opacity: 0.14,
                    child: SvgPicture.asset(
                      'assets/svg/floating_curve.svg',
                      width: 185,
                    ),
                  ),
                ),
              ),

              // 4. رمز بوصلة / شكل هندسي مستوحى من السفر يمين الشاشة
              Positioned(
                top: 360,
                right: -12,
                child: Transform.translate(
                  offset: Offset(0, -geoFloatY),
                  child: Opacity(
                    opacity: 0.11,
                    child: SvgPicture.asset(
                      'assets/svg/floating_compass_geo.svg',
                      width: 58,
                    ),
                  ),
                ),
              ),

              // 5. طائرة صغيرة مع مسار طيران منقط فوق المنطقة السفلية اليسرى
              Positioned(
                bottom: 122,
                left: 16,
                child: Transform.translate(
                  offset: Offset(cloudDrift * 0.4, -planeFloatY),
                  child: Opacity(
                    opacity: 0.18,
                    child: SvgPicture.asset(
                      'assets/svg/floating_plane_trail.svg',
                      width: 112,
                    ),
                  ),
                ),
              ),

              // 6. سحابة شفافة خفيفة قريبة من الزخرفة السفلية اليمنى
              Positioned(
                bottom: 92,
                right: 12 - (cloudDrift * 0.5),
                child: Opacity(
                  opacity: 0.16,
                  child: ImageFiltered(
                    imageFilter: ImageFilter.blur(sigmaX: 2.5, sigmaY: 2.5),
                    child: SvgPicture.asset(
                      'assets/svg/floating_cloud.svg',
                      width: 96,
                    ),
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}
