import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:my_app/core/core.dart';
import 'package:my_app/features/notifications/notifications_screen.dart';

List<TravoraNotification> _sampleNotifications() => [
      const TravoraNotification(
        id: 'n1',
        title: 'تأكيد الحجز',
        sub: 'تم تأكيد حجز رحلتك إلى القاهرة بنجاح',
        time: 'منذ ساعة',
        category: NotificationCategory.trips,
        type: NotificationType.bookingConfirmed,
        isRead: false,
      ),
      const TravoraNotification(
        id: 'n2',
        title: 'عرض خاص',
        sub: 'خصم 15% على فنادق شرم الشيخ',
        time: 'منذ يوم واحد',
        category: NotificationCategory.offers,
        type: NotificationType.offerAvailable,
        isRead: false,
      ),
      const TravoraNotification(
        id: 'n3',
        title: 'تحديث الرحلة',
        sub: 'تم تحديث موعد رحلتك إلى الأقصر',
        time: 'منذ يومين',
        category: NotificationCategory.trips,
        type: NotificationType.tripUpdated,
        isRead: false,
      ),
      const TravoraNotification(
        id: 'n4',
        title: 'مرحباً بك في ترافورا',
        sub: 'نشكرك على انضمامك إلى رحلاتنا المميزة',
        time: 'منذ أسبوع',
        category: NotificationCategory.system,
        type: NotificationType.systemNotification,
        isRead: true,
      ),
    ];

Widget _wrapScreen(Widget child) {
  return MaterialApp(
    home: MediaQuery(
      data: const MediaQueryData(
        size: Size(390, 844),
        disableAnimations: true,
      ),
      child: child,
    ),
  );
}

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
    TravoraNotifications.items.value = const [];
  });

  testWidgets(
      'renders on small phone (360x640) and large phone (430x932) without overflow',
      (tester) async {
    for (final size in [const Size(360, 640), const Size(430, 932)]) {
      tester.view.physicalSize = size;
      tester.view.devicePixelRatio = 1.0;

      await tester.pumpWidget(
        _wrapScreen(
          NotificationsScreen(
            loaderOverride: () async => _sampleNotifications(),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('الإشعارات'), findsOneWidget);
      expect(find.text('ابقَ على اطلاع دائم بآخر المستجدات'), findsOneWidget);
      expect(find.byType(TravoraBrandLogo), findsOneWidget);
      expect(find.byKey(const ValueKey('notifications_unread_badge')),
          findsOneWidget);
      expect(find.text('3'), findsOneWidget);
      expect(find.text('تأكيد الحجز'), findsOneWidget);

      await tester.scrollUntilVisible(
        find.text('لا توجد إشعارات أخرى'),
        200,
        scrollable: find.byType(Scrollable).first,
      );
      expect(find.text('لا توجد إشعارات أخرى'), findsOneWidget);
      expect(tester.takeException(), isNull);
    }

    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });
  });

  testWidgets('filters notifications by category tabs cleanly', (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1.0;

    await tester.pumpWidget(
      _wrapScreen(
        NotificationsScreen(
          loaderOverride: () async => _sampleNotifications(),
        ),
      ),
    );
    await tester.pumpAndSettle();

    // جميع الإشعارات ظاهرة في "الكل"
    expect(find.text('تأكيد الحجز'), findsOneWidget);
    expect(find.text('عرض خاص'), findsOneWidget);

    // الانتقال إلى تبويب "العروض"
    await tester.tap(find.byKey(const ValueKey('notif_tab_offers')));
    await tester.pumpAndSettle();
    expect(find.text('عرض خاص'), findsOneWidget);
    expect(find.text('تأكيد الحجز'), findsNothing);

    // الانتقال إلى تبويب "النظام"
    await tester.tap(find.byKey(const ValueKey('notif_tab_system')));
    await tester.pumpAndSettle();
    expect(find.text('مرحباً بك في ترافورا'), findsOneWidget);
    expect(find.text('عرض خاص'), findsNothing);

    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });
  });

  testWidgets('marks all notifications as read and hides button and badge',
      (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1.0;

    await tester.pumpWidget(
      _wrapScreen(
        NotificationsScreen(
          loaderOverride: () async => _sampleNotifications(),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.byKey(const ValueKey('mark_all_read_button')), findsOneWidget);
    expect(find.byKey(const ValueKey('notifications_unread_badge')),
        findsOneWidget);

    await tester.tap(find.byKey(const ValueKey('mark_all_read_button')));
    await tester.pumpAndSettle();

    expect(find.byKey(const ValueKey('mark_all_read_button')), findsNothing);
    expect(
        find.byKey(const ValueKey('notifications_unread_badge')), findsNothing);
    expect(TravoraNotifications.unreadCount, 0);

    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });
  });

  testWidgets('displays empty state when there are no notifications',
      (tester) async {
    await tester.pumpWidget(
      _wrapScreen(
        NotificationsScreen(
          loaderOverride: () async => const [],
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.byKey(const ValueKey('notifications_empty_state')),
        findsOneWidget);
    expect(find.text('لا توجد إشعارات حالياً'), findsOneWidget);
    expect(
        find.text('سنخبرك بكل جديد يتعلق برحلاتك وحجوزاتك.'), findsOneWidget);
    expect(find.byKey(const ValueKey('mark_all_read_button')), findsNothing);
  });

  testWidgets('displays error state and recovers on retry', (tester) async {
    var shouldFail = true;

    await tester.pumpWidget(
      _wrapScreen(
        NotificationsScreen(
          loaderOverride: () async {
            if (shouldFail) {
              throw Exception('فشل الاتصال بالخادم');
            }
            return _sampleNotifications();
          },
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.byKey(const ValueKey('notifications_error_state')),
        findsOneWidget);
    expect(find.text('تعذر تحميل الإشعارات'), findsOneWidget);

    shouldFail = false;
    await tester.tap(find.byKey(const ValueKey('notifications_retry_button')));
    await tester.pumpAndSettle();

    expect(
        find.byKey(const ValueKey('notifications_error_state')), findsNothing);
    expect(find.text('تأكيد الحجز'), findsOneWidget);
  });

  testWidgets('displays loading skeleton while fetching notifications',
      (tester) async {
    final completer = Completer<List<TravoraNotification>>();

    await tester.pumpWidget(
      _wrapScreen(
        NotificationsScreen(
          loaderOverride: () => completer.future,
        ),
      ),
    );
    await tester.pump();

    expect(
        find.byKey(const ValueKey('notifications_skeleton')), findsOneWidget);

    completer.complete(_sampleNotifications());
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('notifications_skeleton')), findsNothing);
    expect(find.text('تأكيد الحجز'), findsOneWidget);
  });
}
