import 'package:flutter/material.dart';
import 'package:my_app/core/core.dart';

/// ألوان الهوية الموحدة للصفحة الرئيسية
class TravoraHomeColors {
  const TravoraHomeColors._();

  static const Color primaryBlue = Color(0xFF0868D7);
  static const Color skyBlue = Color(0xFF00AEEB);
  static const Color cyan = Color(0xFF08C6E9);
  static const Color deepNavy = Color(0xFF082F70);
  static const Color background = Color(0xFFF1F7FF);
  static const Color surface = Color(0xFFFFFFFF);
  static const Color border = Color(0xFFD9E7FA);
  static const Color text = Color(0xFF10366E);
  static const Color mutedText = Color(0xFF8299BB);
}

class HomeHeader extends StatelessWidget {
  final int unreadNotifications;
  final VoidCallback onSearchTap;
  final VoidCallback onNotificationsTap;
  final VoidCallback onProfileTap;

  const HomeHeader({
    super.key,
    required this.unreadNotifications,
    required this.onSearchTap,
    required this.onNotificationsTap,
    required this.onProfileTap,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          // اليمين في RTL: شعار Travora الجديد الأصلي فقط (بدون الشعار القديم)
          const Flexible(
            child: FittedBox(
              fit: BoxFit.scaleDown,
              alignment: AlignmentDirectional.centerStart,
              child: TravoraBrandLogo(compact: true),
            ),
          ),
          const SizedBox(width: 8),

          // اليسار في RTL: البحث + الإشعارات مع Badge + الملف الشخصي
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              _CircleHeaderButton(
                tooltip: 'البحث',
                icon: Icons.search_rounded,
                onTap: onSearchTap,
              ),
              const SizedBox(width: 8),
              _CircleHeaderButton(
                tooltip: 'الإشعارات',
                icon: Icons.notifications_none_rounded,
                showBadge: unreadNotifications > 0,
                onTap: onNotificationsTap,
              ),
              const SizedBox(width: 8),
              _CircleHeaderButton(
                tooltip: 'حسابي',
                icon: Icons.person_outline_rounded,
                onTap: onProfileTap,
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _CircleHeaderButton extends StatelessWidget {
  final String tooltip;
  final IconData icon;
  final bool showBadge;
  final VoidCallback onTap;

  const _CircleHeaderButton({
    required this.tooltip,
    required this.icon,
    required this.onTap,
    this.showBadge = false,
  });

  @override
  Widget build(BuildContext context) {
    return Tooltip(
      message: tooltip,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Material(
            color: Colors.white.withValues(alpha: 0.88),
            shape: const CircleBorder(
              side: BorderSide(color: Color(0xCCFFFFFF), width: 1.2),
            ),
            elevation: 2,
            shadowColor: const Color(0x1F082F70),
            child: InkWell(
              onTap: onTap,
              customBorder: const CircleBorder(),
              child: SizedBox(
                width: 40,
                height: 40,
                child: Icon(
                  icon,
                  size: 20,
                  color: TravoraHomeColors.deepNavy,
                ),
              ),
            ),
          ),
          if (showBadge)
            Positioned(
              top: 2,
              right: 2,
              child: Container(
                width: 9,
                height: 9,
                decoration: BoxDecoration(
                  color: const Color(0xFFE53935),
                  shape: BoxShape.circle,
                  border: Border.all(color: Colors.white, width: 1.5),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
