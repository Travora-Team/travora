import 'package:flutter/material.dart';
import 'package:my_app/features/notifications/widgets/notification_palette.dart';

/// حالة التحميل (Skeleton Cards)
class NotificationSkeletonList extends StatelessWidget {
  const NotificationSkeletonList({super.key});

  @override
  Widget build(BuildContext context) {
    return Column(
      key: const ValueKey('notifications_skeleton'),
      children: List.generate(4, (index) => const _SkeletonCard()),
    );
  }
}

class _SkeletonCard extends StatelessWidget {
  const _SkeletonCard();

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: NotificationPalette.surface,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: NotificationPalette.border),
      ),
      child: Row(
        children: [
          Container(
            width: 50,
            height: 50,
            decoration: const BoxDecoration(
              color: NotificationPalette.lightBlue,
              shape: BoxShape.circle,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  height: 14,
                  width: 130,
                  decoration: BoxDecoration(
                    color: NotificationPalette.lightBlue,
                    borderRadius: BorderRadius.circular(8),
                  ),
                ),
                const SizedBox(height: 8),
                Container(
                  height: 11,
                  width: double.infinity,
                  decoration: BoxDecoration(
                    color: NotificationPalette.background,
                    borderRadius: BorderRadius.circular(8),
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

/// الحالة الفارغة — عندما لا توجد إشعارات
class NotificationEmptyState extends StatelessWidget {
  final bool isFilteredEmpty;
  final VoidCallback? onShowAll;
  final VoidCallback? onExploreTrips;

  const NotificationEmptyState({
    super.key,
    this.isFilteredEmpty = false,
    this.onShowAll,
    this.onExploreTrips,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      key: const ValueKey('notifications_empty_state'),
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 34),
      decoration: BoxDecoration(
        color: NotificationPalette.surface.withValues(alpha: 0.96),
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: NotificationPalette.border),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0C082F70),
            blurRadius: 18,
            offset: Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 72,
            height: 72,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              gradient: LinearGradient(
                begin: Alignment.topRight,
                end: Alignment.bottomLeft,
                colors: [
                  NotificationPalette.skyBlue.withValues(alpha: 0.16),
                  NotificationPalette.primaryBlue.withValues(alpha: 0.08),
                ],
              ),
              border: Border.all(color: NotificationPalette.border),
            ),
            child: const Icon(
              Icons.notifications_none_rounded,
              size: 36,
              color: NotificationPalette.primaryBlue,
            ),
          ),
          const SizedBox(height: 16),
          const Text(
            'لا توجد إشعارات حالياً',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w900,
              color: NotificationPalette.deepNavy,
            ),
          ),
          const SizedBox(height: 8),
          const Text(
            'سنخبرك بكل جديد يتعلق برحلاتك وحجوزاتك.',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 13.5,
              height: 1.55,
              color: NotificationPalette.secondaryText,
            ),
          ),
          const SizedBox(height: 20),
          if (isFilteredEmpty && onShowAll != null)
            OutlinedButton.icon(
              onPressed: onShowAll,
              style: OutlinedButton.styleFrom(
                foregroundColor: NotificationPalette.primaryBlue,
                side: const BorderSide(color: NotificationPalette.unreadBorder),
                padding: const EdgeInsets.symmetric(
                  horizontal: 20,
                  vertical: 12,
                ),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16),
                ),
              ),
              icon: const Icon(Icons.grid_view_rounded, size: 18),
              label: const Text(
                'عرض كل الإشعارات',
                style: TextStyle(fontWeight: FontWeight.w800),
              ),
            )
          else if (onExploreTrips != null)
            ElevatedButton.icon(
              onPressed: onExploreTrips,
              style: ElevatedButton.styleFrom(
                backgroundColor: NotificationPalette.primaryBlue,
                foregroundColor: Colors.white,
                elevation: 0,
                padding: const EdgeInsets.symmetric(
                  horizontal: 22,
                  vertical: 13,
                ),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16),
                ),
              ),
              icon: const Icon(Icons.explore_outlined, size: 18),
              label: const Text(
                'استكشف رحلاتك القادمة',
                style: TextStyle(fontWeight: FontWeight.w800),
              ),
            ),
        ],
      ),
    );
  }
}

/// حالة الخطأ عند تعذر تحميل الإشعارات مع زر إعادة المحاولة
class NotificationErrorState extends StatelessWidget {
  final String? message;
  final VoidCallback onRetry;

  const NotificationErrorState({
    super.key,
    this.message,
    required this.onRetry,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      key: const ValueKey('notifications_error_state'),
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 30),
      decoration: BoxDecoration(
        color: NotificationPalette.surface.withValues(alpha: 0.96),
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: NotificationPalette.border),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0C082F70),
            blurRadius: 18,
            offset: Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 64,
            height: 64,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: NotificationPalette.badgeRed.withValues(alpha: 0.1),
            ),
            child: const Icon(
              Icons.wifi_off_rounded,
              size: 32,
              color: NotificationPalette.badgeRed,
            ),
          ),
          const SizedBox(height: 14),
          const Text(
            'تعذر تحميل الإشعارات',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 17,
              fontWeight: FontWeight.w900,
              color: NotificationPalette.deepNavy,
            ),
          ),
          if (message != null && message!.trim().isNotEmpty) ...[
            const SizedBox(height: 6),
            Text(
              message!,
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 13,
                color: NotificationPalette.secondaryText,
                height: 1.5,
              ),
            ),
          ],
          const SizedBox(height: 18),
          ElevatedButton.icon(
            key: const ValueKey('notifications_retry_button'),
            onPressed: onRetry,
            style: ElevatedButton.styleFrom(
              backgroundColor: NotificationPalette.primaryBlue,
              foregroundColor: Colors.white,
              elevation: 0,
              padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 12),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(16),
              ),
            ),
            icon: const Icon(Icons.refresh_rounded, size: 18),
            label: const Text(
              'إعادة المحاولة',
              style: TextStyle(fontWeight: FontWeight.w800),
            ),
          ),
        ],
      ),
    );
  }
}

/// فاصل نهاية قائمة الإشعارات
class NotificationEndOfListFooter extends StatelessWidget {
  const NotificationEndOfListFooter({super.key});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 14),
      child: Row(
        children: [
          Expanded(
            child: Container(
              height: 1,
              color: NotificationPalette.border,
            ),
          ),
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 12),
            child: Text(
              'لا توجد إشعارات أخرى',
              style: TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w600,
                color: NotificationPalette.secondaryText,
              ),
            ),
          ),
          Expanded(
            child: Container(
              height: 1,
              color: NotificationPalette.border,
            ),
          ),
        ],
      ),
    );
  }
}
