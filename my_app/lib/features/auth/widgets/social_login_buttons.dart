import 'package:flutter/material.dart';
import 'package:my_app/features/auth/widgets/login_background.dart';

/// يعرض أزرار تسجيل الدخول الاجتماعي فقط للمزودين المهيّئين فعلياً في الباك-إند.
/// لا يتم عرض أي مزود غير مهيأ كأنه يعمل.
class SocialLoginButtons extends StatelessWidget {
  final VoidCallback? onGoogleTap;
  final VoidCallback? onAppleTap;
  final VoidCallback? onXTap;
  final bool enabled;

  const SocialLoginButtons({
    super.key,
    this.onGoogleTap,
    this.onAppleTap,
    this.onXTap,
    this.enabled = true,
  });

  bool get hasConfiguredProviders =>
      onGoogleTap != null || onAppleTap != null || onXTap != null;

  @override
  Widget build(BuildContext context) {
    if (!hasConfiguredProviders) {
      return const SizedBox.shrink();
    }

    final buttons = <Widget>[
      if (onGoogleTap != null)
        Expanded(
          child: _SocialButton(
            label: 'Google',
            icon: const _GoogleMark(),
            onTap: enabled ? onGoogleTap : null,
          ),
        ),
      if (onAppleTap != null)
        Expanded(
          child: _SocialButton(
            label: 'Apple',
            icon: const Icon(
              Icons.apple,
              size: 20,
              color: Color(0xFF111827),
            ),
            onTap: enabled ? onAppleTap : null,
          ),
        ),
      if (onXTap != null)
        Expanded(
          child: _SocialButton(
            label: 'X',
            icon: const Text(
              '𝕏',
              style: TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.w800,
                color: Color(0xFF111827),
              ),
            ),
            onTap: enabled ? onXTap : null,
          ),
        ),
    ];

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        const SizedBox(height: 16),
        const Row(
          children: [
            Expanded(
              child: Divider(
                color: TravoraLoginColors.border,
                thickness: 1,
              ),
            ),
            Padding(
              padding: EdgeInsets.symmetric(horizontal: 14),
              child: Text(
                'أو',
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                  color: TravoraLoginColors.deepNavy,
                ),
              ),
            ),
            Expanded(
              child: Divider(
                color: TravoraLoginColors.border,
                thickness: 1,
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),
        Directionality(
          textDirection: TextDirection.ltr,
          child: Row(
            children: [
              for (var i = 0; i < buttons.length; i++) ...[
                if (i > 0) const SizedBox(width: 10),
                buttons[i],
              ],
            ],
          ),
        ),
      ],
    );
  }
}

class _SocialButton extends StatelessWidget {
  final String label;
  final Widget icon;
  final VoidCallback? onTap;

  const _SocialButton({
    required this.label,
    required this.icon,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: TravoraLoginColors.surface,
      borderRadius: BorderRadius.circular(24),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(24),
        child: Container(
          height: 46,
          padding: const EdgeInsets.symmetric(horizontal: 10),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(24),
            border: Border.all(
              color: TravoraLoginColors.border,
              width: 1.2,
            ),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              icon,
              const SizedBox(width: 6),
              Flexible(
                child: Text(
                  label,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                    color: TravoraLoginColors.deepNavy,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _GoogleMark extends StatelessWidget {
  const _GoogleMark();

  @override
  Widget build(BuildContext context) {
    return const SizedBox(
      width: 18,
      height: 18,
      child: CustomPaint(painter: _GoogleLogoPainter()),
    );
  }
}

class _GoogleLogoPainter extends CustomPainter {
  const _GoogleLogoPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final radius = size.width * 0.44;
    final stroke = size.width * 0.19;

    final rect = Rect.fromCircle(center: center, radius: radius);
    Paint seg(Color color) => Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.butt;

    canvas.drawArc(rect, -0.5, 1.5, false, seg(const Color(0xFF4285F4)));
    canvas.drawArc(rect, 1.0, 1.45, false, seg(const Color(0xFF34A853)));
    canvas.drawArc(rect, 2.45, 1.25, false, seg(const Color(0xFFFBBC05)));
    canvas.drawArc(rect, 3.7, 1.65, false, seg(const Color(0xFFEA4335)));

    canvas.drawLine(
      Offset(center.dx, center.dy),
      Offset(center.dx + radius + stroke * 0.15, center.dy),
      Paint()
        ..color = const Color(0xFF4285F4)
        ..strokeWidth = stroke
        ..strokeCap = StrokeCap.butt,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
