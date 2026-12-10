import 'package:flutter/material.dart';
import 'package:my_app/core/models/travora_notification.dart';
import 'package:my_app/features/notifications/widgets/notification_palette.dart';

/// أيقونة دائرية مميزة لكل نوع من الإشعارات
class NotificationIcon extends StatelessWidget {
  final NotificationType type;
  final bool isRead;

  const NotificationIcon({
    super.key,
    required this.type,
    required this.isRead,
  });

  IconData get _icon {
    switch (type) {
      case NotificationType.bookingConfirmed:
        return Icons.flight_rounded;
      case NotificationType.tripUpdated:
        return Icons.calendar_month_rounded;
      case NotificationType.offerAvailable:
        return Icons.local_offer_outlined;
      case NotificationType.travelTip:
        return Icons.lightbulb_outline_rounded;
      case NotificationType.systemNotification:
        return Icons.favorite_border_rounded;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 50,
      height: 50,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: isRead
            ? NotificationPalette.lightBlue.withValues(alpha: 0.72)
            : NotificationPalette.lightBlue,
        border: Border.all(
          color: isRead
              ? NotificationPalette.border
              : NotificationPalette.unreadBorder,
          width: 1,
        ),
      ),
      child: Icon(
        _icon,
        size: 24,
        color: isRead
            ? NotificationPalette.primaryBlue.withValues(alpha: 0.78)
            : NotificationPalette.primaryBlue,
      ),
    );
  }
}

/// بطاقة إشعار مفردة مطابقة لهوية Travora مع تمييز المقروء وغير المقروء
class NotificationCard extends StatelessWidget {
  final TravoraNotification notification;
  final VoidCallback onTap;

  const NotificationCard({
    super.key,
    required this.notification,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final isUnread = !notification.isRead;

    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Material(
        color: isUnread
            ? NotificationPalette.unreadSurface
            : NotificationPalette.surface,
        borderRadius: BorderRadius.circular(20),
        child: InkWell(
          key: ValueKey('notif_card_${notification.effectiveId}'),
          onTap: onTap,
          borderRadius: BorderRadius.circular(20),
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 220),
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(20),
              border: Border.all(
                color: isUnread
                    ? NotificationPalette.unreadBorder
                    : NotificationPalette.border,
                width: isUnread ? 1.2 : 1.0,
              ),
              boxShadow: const [
                BoxShadow(
                  color: Color(0x0D082F70),
                  blurRadius: 14,
                  offset: Offset(0, 6),
                ),
              ],
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                NotificationIcon(
                  type: notification.type,
                  isRead: notification.isRead,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.center,
                        children: [
                          Expanded(
                            child: Text(
                              notification.title,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 15.5,
                                fontWeight: isUnread
                                    ? FontWeight.w900
                                    : FontWeight.w700,
                                color: NotificationPalette.deepNavy,
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          if (isUnread) ...[
                            Container(
                              key: ValueKey(
                                'notif_unread_dot_${notification.effectiveId}',
                              ),
                              width: 8,
                              height: 8,
                              decoration: const BoxDecoration(
                                color: NotificationPalette.unreadIndicator,
                                shape: BoxShape.circle,
                              ),
                            ),
                            const SizedBox(width: 6),
                          ],
                          Text(
                            notification.time,
                            style: const TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w600,
                              color: NotificationPalette.secondaryText,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 5),
                      Text(
                        notification.description,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 13,
                          height: 1.4,
                          fontWeight:
                              isUnread ? FontWeight.w600 : FontWeight.w500,
                          color: isUnread
                              ? NotificationPalette.subtitleText
                              : NotificationPalette.secondaryText,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 6),
                const Icon(
                  Icons.chevron_right_rounded,
                  size: 20,
                  color: NotificationPalette.secondaryText,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// زر "تحديد الكل كمقروء" — يظهر فقط عند وجود إشعارات غير مقروءة
class MarkAllReadButton extends StatelessWidget {
  final int unreadCount;
  final VoidCallback onPressed;

  const MarkAllReadButton({
    super.key,
    required this.unreadCount,
    required this.onPressed,
  });

  @override
  Widget build(BuildContext context) {
    if (unreadCount <= 0) return const SizedBox.shrink();

    return Align(
      alignment: AlignmentDirectional.centerEnd,
      child: TextButton.icon(
        key: const ValueKey('mark_all_read_button'),
        onPressed: onPressed,
        style: TextButton.styleFrom(
          backgroundColor: NotificationPalette.lightBlue,
          foregroundColor: NotificationPalette.primaryBlue,
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18),
            side: const BorderSide(color: NotificationPalette.unreadBorder),
          ),
        ),
        icon: const Icon(Icons.done_all_rounded, size: 17),
        label: const Text(
          'تحديد الكل كمقروء',
          style: TextStyle(
            fontSize: 12.5,
            fontWeight: FontWeight.w800,
          ),
        ),
      ),
    );
  }
}
