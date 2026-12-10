import 'package:flutter/material.dart';
import 'package:my_app/core/core.dart';
import 'package:my_app/features/notifications/widgets/notification_palette.dart';

/// رأس شاشة الإشعارات:
/// - شعار Travora الأصلي + زر الرجوع
/// - عنوان "الإشعارات" والوصف
/// - أيقونة جرس كبيرة بتدرج أزرق مع شارة عدد غير المقروء
class NotificationsHeader extends StatelessWidget {
  final int unreadCount;
  final bool isCompact;
  final VoidCallback onBack;

  const NotificationsHeader({
    super.key,
    required this.unreadCount,
    required this.isCompact,
    required this.onBack,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        gradient: NotificationPalette.skyHeaderGradient,
      ),
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: EdgeInsets.fromLTRB(
            isCompact ? 16 : 20,
            10,
            isCompact ? 16 : 20,
            14,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // الصف العلوي: الشعار الأصلي + زر الرجوع
              Row(
                children: [
                  const Flexible(
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      alignment: AlignmentDirectional.centerStart,
                      child: Padding(
                        padding: EdgeInsets.symmetric(vertical: 4),
                        child: TravoraBrandLogo(compact: true),
                      ),
                    ),
                  ),
                  const Spacer(),
                  _HeaderBackButton(onTap: onBack),
                ],
              ),
              SizedBox(height: isCompact ? 14 : 18),

              // صف العنوان والوصف + أيقونة الجرس الكبيرة مع شارة العدد
              Row(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'الإشعارات',
                          style: TextStyle(
                            fontSize: isCompact ? 26 : 30,
                            fontWeight: FontWeight.w900,
                            color: NotificationPalette.deepNavy,
                            height: 1.15,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          'ابقَ على اطلاع دائم بآخر المستجدات',
                          style: TextStyle(
                            fontSize: isCompact ? 13 : 14,
                            fontWeight: FontWeight.w600,
                            color: NotificationPalette.subtitleText,
                            height: 1.4,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  _GradientBellBadge(
                    unreadCount: unreadCount,
                    size: isCompact ? 62 : 70,
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _HeaderBackButton extends StatelessWidget {
  final VoidCallback onTap;

  const _HeaderBackButton({required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Tooltip(
      message: 'رجوع',
      child: Material(
        color: Colors.white.withValues(alpha: 0.85),
        shape: const CircleBorder(),
        elevation: 0,
        child: InkWell(
          onTap: onTap,
          customBorder: const CircleBorder(),
          child: Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              border: Border.all(
                color: Colors.white.withValues(alpha: 0.9),
                width: 1.2,
              ),
              boxShadow: const [
                BoxShadow(
                  color: Color(0x14082F70),
                  blurRadius: 12,
                  offset: Offset(0, 4),
                ),
              ],
            ),
            child: const Icon(
              Icons.arrow_forward_ios_rounded,
              size: 18,
              color: NotificationPalette.primaryBlue,
            ),
          ),
        ),
      ),
    );
  }
}

/// أيقونة الجرس البارزة بتدرج أزرق وشارة حمراء لعدد الإشعارات غير المقروءة
class _GradientBellBadge extends StatelessWidget {
  final int unreadCount;
  final double size;

  const _GradientBellBadge({
    required this.unreadCount,
    required this.size,
  });

  @override
  Widget build(BuildContext context) {
    final badgeLabel = unreadCount > 99 ? '99+' : '$unreadCount';

    return SizedBox(
      width: size + 14,
      height: size + 6,
      child: Stack(
        clipBehavior: Clip.none,
        alignment: Alignment.center,
        children: [
          // هالة ضوئية زرقاء ناعمة خلف الجرس
          Container(
            width: size,
            height: size,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              gradient: RadialGradient(
                colors: [
                  NotificationPalette.skyBlue.withValues(alpha: 0.24),
                  NotificationPalette.primaryBlue.withValues(alpha: 0.04),
                  Colors.transparent,
                ],
              ),
            ),
          ),

          // جسم الجرس بتدرج أزرق غني
          Transform.rotate(
            angle: -0.1,
            child: Container(
              width: size * 0.84,
              height: size * 0.84,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: const LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [
                    Color(0xFF43C6FF),
                    NotificationPalette.primaryBlue,
                    Color(0xFF0453B3),
                  ],
                ),
                boxShadow: [
                  BoxShadow(
                    color:
                        NotificationPalette.primaryBlue.withValues(alpha: 0.34),
                    blurRadius: 18,
                    offset: const Offset(0, 8),
                  ),
                ],
              ),
              child: Icon(
                Icons.notifications_active_rounded,
                color: Colors.white,
                size: size * 0.48,
              ),
            ),
          ),

          // شارة العدد الحمراء (تظهر فقط عند وجود إشعارات غير مقروءة)
          if (unreadCount > 0)
            Positioned(
              top: 0,
              left: 4,
              child: Container(
                key: const ValueKey('notifications_unread_badge'),
                constraints: const BoxConstraints(minWidth: 24, minHeight: 24),
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: NotificationPalette.badgeRed,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: Colors.white, width: 2),
                  boxShadow: [
                    BoxShadow(
                      color:
                          NotificationPalette.badgeRed.withValues(alpha: 0.35),
                      blurRadius: 8,
                      offset: const Offset(0, 3),
                    ),
                  ],
                ),
                alignment: Alignment.center,
                child: Text(
                  badgeLabel,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 11,
                    fontWeight: FontWeight.w900,
                    height: 1.1,
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
