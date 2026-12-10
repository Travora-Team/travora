import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

/// زخرفة سفلية متعددة الطبقات باستخدام flutter_svg:
/// - موجات خلفية سماوية متداخلة
/// - Silhouette لمعالم مصرية (أهرامات + مساجد + مآذن) بأزرق فاتح جداً
/// - مسار طائرة منقط وطائرة تطفو بهدوء
/// - موجات أمامية متدرجة مع حجاب ضبابي أبيض علوي ناعم
class TravoraFooterIllustration extends StatefulWidget {
  final double height;

  const TravoraFooterIllustration({
    super.key,
    this.height = 132,
  });

  @override
  State<TravoraFooterIllustration> createState() =>
      _TravoraFooterIllustrationState();
}

class _TravoraFooterIllustrationState extends State<TravoraFooterIllustration>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 9),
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

    return IgnorePointer(
      child: SizedBox(
        height: widget.height,
        width: double.infinity,
        child: AnimatedBuilder(
          animation: _controller,
          builder: (context, _) {
            final t = reduceMotion
                ? 0.5
                : Curves.easeInOutSine.transform(_controller.value);
            final waveShift = (t - 0.5) * 12;
            final planeFloatY = math.sin(t * math.pi) * 4.5;

            return Stack(
              fit: StackFit.expand,
              children: [
                // الطبقة 1: الموجة الخلفية السماوية
                Positioned(
                  left: -16 + waveShift,
                  right: -16 - waveShift,
                  bottom: 0,
                  height: widget.height * 0.92,
                  child: SvgPicture.asset(
                    'assets/svg/footer_waves_back.svg',
                    fit: BoxFit.fill,
                  ),
                ),

                // الطبقة 2: Silhouette المعالم المصرية (أهرامات + مساجد + مآذن)
                Positioned(
                  left: 0,
                  right: 0,
                  bottom: 8,
                  height: widget.height * 0.86,
                  child: SvgPicture.asset(
                    'assets/svg/footer_skyline.svg',
                    fit: BoxFit.contain,
                    alignment: Alignment.bottomCenter,
                  ),
                ),

                // الطبقة 3: الطائرة والمسار المنقط بحركة طفو هادئة
                Positioned(
                  left: 0,
                  right: 0,
                  bottom: 16 + planeFloatY,
                  height: widget.height * 0.82,
                  child: SvgPicture.asset(
                    'assets/svg/footer_plane_arc.svg',
                    fit: BoxFit.contain,
                    alignment: Alignment.bottomCenter,
                  ),
                ),

                // الطبقة 4: الموجات الأمامية المتدرجة (سماوي + انعكاس أبيض شفاف)
                Positioned(
                  left: -14 - (waveShift * 0.7),
                  right: -14 + (waveShift * 0.7),
                  bottom: 0,
                  height: widget.height * 0.62,
                  child: SvgPicture.asset(
                    'assets/svg/footer_waves_front.svg',
                    fit: BoxFit.fill,
                  ),
                ),

                // الطبقة 5: تدرج ضبابي علوي من الأبيض الشفاف لتذويب حافة الزخرفة مع الخلفية
                const Positioned(
                  left: 0,
                  right: 0,
                  top: 0,
                  height: 36,
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [
                          Color(0xE6F4F9FF),
                          Color(0x00F4F9FF),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}
