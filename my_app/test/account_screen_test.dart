import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:my_app/core/core.dart';
import 'package:my_app/features/account/account_screen.dart';
import 'package:my_app/features/auth/login_screen.dart';

Widget _wrapScreen(Widget child) {
  return MaterialApp(
    builder: (context, navigator) => MediaQuery(
      data: MediaQuery.of(context).copyWith(disableAnimations: true),
      child: navigator ?? const SizedBox.shrink(),
    ),
    home: child,
  );
}

void _seedUser({String membershipTier = ''}) {
  TravoraUser.applyFromJson({
    'id': 'u-1',
    'fullName': 'Yousif Fares',
    'email': 'me8999109@gmail.com',
    'phone': '+201003625969',
    'role': 'traveler',
    'membershipTier': membershipTier,
  });
  TravoraUser.bookings = 4;
  TravoraUser.savedPlaces = 7;
  TravoraUser.trips = 2;
  TravoraUser.notifyListeners();
}

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
    TravoraUser.clear();
    TravoraNotifications.items.value = const [];
    TravoraFavorites.clear();
  });

  testWidgets(
      'renders on small phone (360x640) and large phone (430x932) without overflow and shows stats',
      (tester) async {
    _seedUser();

    for (final size in [const Size(360, 640), const Size(430, 932)]) {
      tester.view.physicalSize = size;
      tester.view.devicePixelRatio = 1.0;

      await tester.pumpWidget(
        _wrapScreen(
          AccountScreen(
            statsSyncOverride: () async {},
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.byType(TravoraBrandLogo), findsOneWidget);
      expect(find.text('مرحباً بك في حسابك'), findsOneWidget);
      expect(find.text('Yousif Fares'), findsOneWidget);
      expect(find.text('me8999109@gmail.com'), findsOneWidget);
      expect(find.text('+201003625969'), findsOneWidget);

      // شارة العضوية لا تظهر إلا عند توفرها فعلياً في بيانات المستخدم
      expect(
          find.byKey(const ValueKey('account_membership_badge')), findsNothing);

      // إحصائيات المستخدم الثلاثية ظاهرة بالأرقام الحقيقية
      expect(
          find.byKey(const ValueKey('account_stats_section')), findsOneWidget);
      expect(find.text('4'), findsOneWidget);
      expect(find.text('7'), findsOneWidget);
      expect(find.text('2'), findsOneWidget);
      expect(find.text('حجوزات'), findsOneWidget);
      expect(find.text('أماكن محفوظة'), findsOneWidget);
      expect(find.text('رحلات'), findsOneWidget);
      expect(tester.takeException(), isNull);
    }

    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });
  });

  testWidgets(
      'shows membership badge when present and unread notifications count',
      (tester) async {
    _seedUser(membershipTier: 'premium');
    TravoraNotifications.items.value = const [
      TravoraNotification(
        id: 'n1',
        title: 'تأكيد الحجز',
        sub: 'تم تأكيد حجزك',
        time: 'الآن',
        isRead: false,
      ),
      TravoraNotification(
        id: 'n2',
        title: 'عرض خاص',
        sub: 'خصم جديد',
        time: 'أمس',
        isRead: false,
      ),
    ];

    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1.0;

    await tester.pumpWidget(
      _wrapScreen(
        AccountScreen(
          statsSyncOverride: () async {},
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(
      find.byKey(const ValueKey('account_membership_badge')),
      findsOneWidget,
    );
    expect(find.text('عضوية Travora المميزة'), findsOneWidget);

    await tester.scrollUntilVisible(
      find.byKey(const ValueKey('account_notifications_badge')),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(
      find.byKey(const ValueKey('account_notifications_badge')),
      findsOneWidget,
    );

    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });
  });

  testWidgets('opens active devices sheet and displays real sessions',
      (tester) async {
    _seedUser();
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1.0;

    await tester.pumpWidget(
      _wrapScreen(
        AccountScreen(
          statsSyncOverride: () async {},
          sessionsLoaderOverride: () async => const [
            TravoraDeviceSession(
              id: 's1',
              deviceName: 'iPhone 16 Pro • iOS',
              browser: 'Travora App',
              os: 'iOS',
              icon: '📱',
              lastSeenAt: 'الآن',
              isCurrent: true,
            ),
            TravoraDeviceSession(
              id: 's2',
              deviceName: 'MacBook Pro • Chrome',
              browser: 'Chrome',
              os: 'macOS',
              icon: '💻',
              lastSeenAt: 'منذ ساعة',
              isCurrent: false,
            ),
          ],
        ),
      ),
    );
    await tester.pumpAndSettle();

    await tester.scrollUntilVisible(
      find.byKey(const ValueKey('menu_devices')),
      250,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.tap(find.byKey(const ValueKey('menu_devices')));
    await tester.pumpAndSettle();

    expect(find.text('iPhone 16 Pro • iOS'), findsOneWidget);
    expect(find.text('الجهاز الحالي'), findsOneWidget);
    expect(find.text('MacBook Pro • Chrome'), findsOneWidget);
    expect(find.text('إنهاء'), findsOneWidget);

    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });
  });

  testWidgets(
      'shows logout confirmation dialog, clears session, and navigates to LoginScreen',
      (tester) async {
    _seedUser();
    var logoutCalled = false;

    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1.0;

    await tester.pumpWidget(
      _wrapScreen(
        AccountScreen(
          statsSyncOverride: () async {},
          logoutOverride: () async {
            logoutCalled = true;
            TravoraUser.clear();
          },
        ),
      ),
    );
    await tester.pumpAndSettle();

    await tester.scrollUntilVisible(
      find.byKey(const ValueKey('account_logout_button')),
      300,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.tap(find.byKey(const ValueKey('account_logout_button')));
    await tester.pumpAndSettle();

    expect(
      find.text('هل أنت متأكد أنك تريد تسجيل الخروج من حسابك؟'),
      findsOneWidget,
    );

    await tester.tap(find.byKey(const ValueKey('logout_confirm_button')));
    await tester.pumpAndSettle();

    expect(logoutCalled, isTrue);
    expect(TravoraUser.isLoggedIn, isFalse);
    expect(find.byType(LoginScreen), findsOneWidget);

    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });
  });
}
