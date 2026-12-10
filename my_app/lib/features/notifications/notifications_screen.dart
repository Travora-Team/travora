import 'package:flutter/material.dart';

import 'package:my_app/core/core.dart';
import 'package:my_app/features/bookings/my_bookings_screen.dart';
import 'package:my_app/features/home/widgets/floating_support_button.dart';
import 'package:my_app/features/hotels/hotels_screen.dart';
import 'package:my_app/features/notifications/widgets/notification_card.dart';
import 'package:my_app/features/notifications/widgets/notification_category_tabs.dart';
import 'package:my_app/features/notifications/widgets/notification_palette.dart';
import 'package:my_app/features/notifications/widgets/notification_states.dart';
import 'package:my_app/features/notifications/widgets/notifications_header.dart';
import 'package:my_app/features/support/support_screen.dart';
import 'package:my_app/features/trips/my_trips_screen.dart';

/// شاشة الإشعارات الرئيسية لتطبيق Travora
class NotificationsScreen extends StatefulWidget {
  static const String routeName = '/notifications';

  /// دالة اختيارية لحقن مصدر البيانات أثناء الاختبارات (Widget Tests).
  final Future<List<TravoraNotification>> Function()? loaderOverride;

  const NotificationsScreen({
    super.key,
    this.loaderOverride,
  });

  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  NotificationCategory _selectedCategory = NotificationCategory.all;
  bool _isLoading = true;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _loadNotifications();
  }

  Future<void> _loadNotifications({bool showSkeleton = true}) async {
    if (showSkeleton && mounted) {
      setState(() {
        _isLoading = true;
        _errorMessage = null;
      });
    } else if (mounted) {
      setState(() {
        _errorMessage = null;
      });
    }

    try {
      final loader =
          widget.loaderOverride ?? TravoraNotifications.fetchNotifications;
      final fetched = await loader();
      if (widget.loaderOverride != null) {
        TravoraNotifications.items.value = fetched;
      }
      if (!mounted) return;
      setState(() {
        _isLoading = false;
        _errorMessage = null;
      });
    } catch (error) {
      if (!mounted) return;
      final clean = error.toString().replaceFirst('Exception: ', '').trim();
      setState(() {
        _isLoading = false;
        _errorMessage =
            clean.isNotEmpty ? clean : 'تحقق من اتصالك بالإنترنت وحاول مجدداً.';
      });
    }
  }

  List<TravoraNotification> _filterItems(List<TravoraNotification> all) {
    if (_selectedCategory == NotificationCategory.all) return all;
    return all.where((item) => item.category == _selectedCategory).toList();
  }

  Future<void> _handleMarkAllRead() async {
    await TravoraNotifications.markAllAsRead();
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          behavior: SnackBarBehavior.floating,
          backgroundColor: NotificationPalette.deepNavy,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
          content: const Text(
            'تم تحديد جميع الإشعارات كمقروءة',
            textDirection: TextDirection.rtl,
          ),
        ),
      );
  }

  Future<void> _handleNotificationTap(TravoraNotification notification) async {
    if (!notification.isRead) {
      await TravoraNotifications.markAsRead(notification.effectiveId);
    }
    if (!mounted) return;

    switch (notification.type) {
      case NotificationType.bookingConfirmed:
        Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => const MyBookingsScreen()),
        );
        break;
      case NotificationType.tripUpdated:
        Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => const MyTripsScreen()),
        );
        break;
      case NotificationType.offerAvailable:
        Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => const HotelsScreen()),
        );
        break;
      case NotificationType.travelTip:
      case NotificationType.systemNotification:
        _showNotificationDetailSheet(notification);
        break;
    }
  }

  void _showNotificationDetailSheet(TravoraNotification notification) {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (sheetCtx) => Directionality(
        textDirection: TextDirection.rtl,
        child: Container(
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
          decoration: const BoxDecoration(
            color: NotificationPalette.surface,
            borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
          ),
          child: SafeArea(
            top: false,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Center(
                  child: Container(
                    width: 42,
                    height: 4,
                    decoration: BoxDecoration(
                      color: NotificationPalette.border,
                      borderRadius: BorderRadius.circular(4),
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    NotificationIcon(type: notification.type, isRead: true),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            notification.title,
                            style: const TextStyle(
                              fontSize: 17,
                              fontWeight: FontWeight.w900,
                              color: NotificationPalette.deepNavy,
                            ),
                          ),
                          const SizedBox(height: 3),
                          Text(
                            notification.time,
                            style: const TextStyle(
                              fontSize: 12,
                              color: NotificationPalette.secondaryText,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                Text(
                  notification.description,
                  style: const TextStyle(
                    fontSize: 14,
                    height: 1.6,
                    color: NotificationPalette.subtitleText,
                  ),
                ),
                const SizedBox(height: 20),
                ElevatedButton(
                  onPressed: () => Navigator.pop(sheetCtx),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: NotificationPalette.primaryBlue,
                    foregroundColor: Colors.white,
                    elevation: 0,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                    ),
                  ),
                  child: const Text(
                    'حسناً',
                    style: TextStyle(fontWeight: FontWeight.w800),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  void _handleBack() {
    if (Navigator.canPop(context)) {
      Navigator.pop(context);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        backgroundColor: NotificationPalette.background,
        body: LayoutBuilder(
          builder: (context, constraints) {
            final isCompact = constraints.maxWidth < 380;
            final hPad = isCompact ? 14.0 : 18.0;

            return TravoraAtmosphericBackground(
              child: Stack(
                children: [
                  // 1. العناصر العائمة (سحب وطائرة ومسار منقط SVG)
                  const Positioned.fill(
                    child: IgnorePointer(
                      child: TravoraFloatingElements(),
                    ),
                  ),

                  // 3. زخرفة المعالم المصرية السفلية متعددة الطبقات
                  const Positioned(
                    left: 0,
                    right: 0,
                    bottom: 0,
                    child: IgnorePointer(
                      child: Opacity(
                        opacity: 0.72,
                        child: TravoraFooterIllustration(height: 135),
                      ),
                    ),
                  ),

                  // 4. المحتوى الرئيسي القابل للسحب للتحديث
                  ValueListenableBuilder<List<TravoraNotification>>(
                    valueListenable: TravoraNotifications.items,
                    builder: (context, allNotifications, _) {
                      final unreadCount =
                          allNotifications.where((item) => !item.isRead).length;
                      final filtered = _filterItems(allNotifications);

                      // حساب عناصر ListView.builder:
                      // [0]: الهيدر
                      // [1]: شريط التصنيفات + زر تحديد الكل كمقروء
                      // [2..]: حالة التحميل / الخطأ / فارغ / بطاقات الإشعارات + فاصل النهاية
                      final bool showItems = !_isLoading &&
                          _errorMessage == null &&
                          filtered.isNotEmpty;
                      final int itemCount =
                          showItems ? 2 + filtered.length + 1 : 3;

                      return RefreshIndicator(
                        color: NotificationPalette.primaryBlue,
                        backgroundColor: Colors.white,
                        onRefresh: () =>
                            _loadNotifications(showSkeleton: false),
                        child: ListView.builder(
                          physics: const AlwaysScrollableScrollPhysics(
                            parent: BouncingScrollPhysics(),
                          ),
                          padding: const EdgeInsets.only(bottom: 100),
                          itemCount: itemCount,
                          itemBuilder: (context, index) {
                            if (index == 0) {
                              return NotificationsHeader(
                                unreadCount: unreadCount,
                                isCompact: isCompact,
                                onBack: _handleBack,
                              );
                            }

                            if (index == 1) {
                              return Padding(
                                padding: EdgeInsets.fromLTRB(hPad, 2, hPad, 14),
                                child: Column(
                                  crossAxisAlignment:
                                      CrossAxisAlignment.stretch,
                                  children: [
                                    NotificationCategoryTabs(
                                      selected: _selectedCategory,
                                      isCompact: isCompact,
                                      onChanged: (category) {
                                        if (category == _selectedCategory) {
                                          return;
                                        }
                                        setState(() {
                                          _selectedCategory = category;
                                        });
                                      },
                                    ),
                                    if (!_isLoading &&
                                        _errorMessage == null &&
                                        unreadCount > 0) ...[
                                      const SizedBox(height: 10),
                                      MarkAllReadButton(
                                        unreadCount: unreadCount,
                                        onPressed: _handleMarkAllRead,
                                      ),
                                    ],
                                  ],
                                ),
                              );
                            }

                            if (_isLoading) {
                              return Padding(
                                padding: EdgeInsets.symmetric(horizontal: hPad),
                                child: const NotificationSkeletonList(),
                              );
                            }

                            if (_errorMessage != null) {
                              return Padding(
                                padding: EdgeInsets.symmetric(horizontal: hPad),
                                child: NotificationErrorState(
                                  message: _errorMessage,
                                  onRetry: () => _loadNotifications(),
                                ),
                              );
                            }

                            if (filtered.isEmpty) {
                              return Padding(
                                padding: EdgeInsets.symmetric(horizontal: hPad),
                                child: NotificationEmptyState(
                                  isFilteredEmpty: _selectedCategory !=
                                          NotificationCategory.all &&
                                      allNotifications.isNotEmpty,
                                  onShowAll: () {
                                    setState(() {
                                      _selectedCategory =
                                          NotificationCategory.all;
                                    });
                                  },
                                  onExploreTrips: () {
                                    Navigator.push(
                                      context,
                                      MaterialPageRoute(
                                        builder: (_) => const MyTripsScreen(),
                                      ),
                                    );
                                  },
                                ),
                              );
                            }

                            final notificationIndex = index - 2;
                            if (notificationIndex == filtered.length) {
                              return Padding(
                                padding: EdgeInsets.symmetric(horizontal: hPad),
                                child: const NotificationEndOfListFooter(),
                              );
                            }

                            final notification = filtered[notificationIndex];
                            return Padding(
                              padding: EdgeInsets.symmetric(horizontal: hPad),
                              child: NotificationCard(
                                notification: notification,
                                onTap: () =>
                                    _handleNotificationTap(notification),
                              ),
                            );
                          },
                        ),
                      );
                    },
                  ),

                  // 5. زر الدعم الفني العائم
                  Positioned(
                    left: 16,
                    bottom: 18,
                    child: FloatingSupportButton(
                      onTap: () => Navigator.push(
                        context,
                        MaterialPageRoute(
                            builder: (_) => const SupportScreen()),
                      ),
                    ),
                  ),
                ],
              ),
            );
          },
        ),
      ),
    );
  }
}
