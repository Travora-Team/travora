import 'package:flutter/material.dart';
import 'package:my_app/core/models/travora_notification.dart';
import 'package:my_app/features/notifications/widgets/notification_palette.dart';

/// شريط تصنيفات الإشعارات (Segmented Control):
/// الكل | الرحلات | العروض | النظام
class NotificationCategoryTabs extends StatelessWidget {
  final NotificationCategory selected;
  final ValueChanged<NotificationCategory> onChanged;
  final bool isCompact;

  const NotificationCategoryTabs({
    super.key,
    required this.selected,
    required this.onChanged,
    required this.isCompact,
  });

  IconData _iconFor(NotificationCategory category) {
    switch (category) {
      case NotificationCategory.all:
        return Icons.grid_view_rounded;
      case NotificationCategory.trips:
        return Icons.flight_rounded;
      case NotificationCategory.offers:
        return Icons.local_offer_outlined;
      case NotificationCategory.system:
        return Icons.settings_outlined;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(5),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.92),
        borderRadius: BorderRadius.circular(28),
        border: Border.all(color: NotificationPalette.border),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0D082F70),
            blurRadius: 14,
            offset: Offset(0, 5),
          ),
        ],
      ),
      child: Row(
        children: NotificationCategory.values.map((category) {
          final isSelected = category == selected;
          return Expanded(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 2),
              child: Material(
                color: Colors.transparent,
                child: InkWell(
                  key: ValueKey('notif_tab_${category.name}'),
                  onTap: () => onChanged(category),
                  borderRadius: BorderRadius.circular(22),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 220),
                    curve: Curves.easeOutCubic,
                    padding: EdgeInsets.symmetric(
                      horizontal: isCompact ? 4 : 8,
                      vertical: 10,
                    ),
                    decoration: BoxDecoration(
                      gradient: isSelected
                          ? NotificationPalette.primaryGradient
                          : null,
                      color: isSelected
                          ? null
                          : NotificationPalette.lightBlue
                              .withValues(alpha: 0.55),
                      borderRadius: BorderRadius.circular(22),
                      boxShadow: isSelected
                          ? [
                              BoxShadow(
                                color: NotificationPalette.primaryBlue
                                    .withValues(alpha: 0.28),
                                blurRadius: 10,
                                offset: const Offset(0, 4),
                              ),
                            ]
                          : null,
                    ),
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            _iconFor(category),
                            size: isCompact ? 15 : 16,
                            color: isSelected
                                ? Colors.white
                                : NotificationPalette.primaryBlue,
                          ),
                          const SizedBox(width: 4),
                          Text(
                            category.labelAr,
                            maxLines: 1,
                            style: TextStyle(
                              fontSize: isCompact ? 12 : 13,
                              fontWeight: isSelected
                                  ? FontWeight.w800
                                  : FontWeight.w700,
                              color: isSelected
                                  ? Colors.white
                                  : NotificationPalette.deepNavy,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          );
        }).toList(),
      ),
    );
  }
}
