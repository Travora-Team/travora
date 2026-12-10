import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:my_app/core/core.dart';
import 'package:my_app/features/home/home_screen.dart';
import 'package:my_app/features/home/services/home_data_service.dart';

Widget _wrapHome(Widget home) {
  return MaterialApp(
    builder: (context, child) => MediaQuery(
      data: MediaQuery.of(context).copyWith(disableAnimations: true),
      child: child ?? const SizedBox.shrink(),
    ),
    home: home,
  );
}

void main() {
  testWidgets('HomeScreen renders Empty State cleanly on small phone (360x640)',
      (tester) async {
    tester.view.physicalSize = const Size(360, 640);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(
      _wrapHome(
        HomeScreen(
          overviewLoaderOverride: () async => const HomeOverviewResult(
            trips: [],
            unreadNotifications: 2,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Travora'), findsOneWidget);
    expect(find.text('رحلتك تبدأ من هنا'), findsOneWidget);
    expect(find.text('الوصول السريع'), findsOneWidget);
    expect(find.text('أحدث رحلاتك'), findsOneWidget);
    expect(find.text('لا توجد رحلات قادمة بعد'), findsOneWidget);
    expect(find.text('عروض خاصة ومميزة'), findsOneWidget);
    expect(find.byType(TravoraAtmosphericBackground), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
      'HomeScreen renders Loaded trip carousel on large phone (430x932)',
      (tester) async {
    tester.view.physicalSize = const Size(430, 932);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(
      _wrapHome(
        HomeScreen(
          overviewLoaderOverride: () async => const HomeOverviewResult(
            trips: [
              HomeTripCardModel(
                id: 't1',
                title: 'رحلة القاهرة التاريخية',
                dateLabel: '15 فبراير 2027',
                guestsLabel: '2 بالغين • غرفة واحدة',
                statusLabel: 'قادمة',
                isUpcoming: true,
                imageAsset: 'assets/images/travora_home_cairo_trip.webp',
                serviceType: 'hotel',
              ),
            ],
            unreadNotifications: 1,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('رحلة القاهرة التاريخية'), findsOneWidget);
    expect(find.text('15 فبراير 2027'), findsOneWidget);
    expect(find.text('عرض التفاصيل'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('HomeScreen renders Error State gracefully and retries', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(430, 932);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    var attempts = 0;
    await tester.pumpWidget(
      _wrapHome(
        HomeScreen(
          overviewLoaderOverride: () async {
            attempts++;
            if (attempts == 1) {
              throw const TravoraApiException('تعذر الاتصال');
            }
            return const HomeOverviewResult(trips: [], unreadNotifications: 0);
          },
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('إعادة المحاولة'), findsOneWidget);
    await tester.tap(find.text('إعادة المحاولة'));
    await tester.pumpAndSettle();

    expect(attempts, 2);
    expect(find.text('لا توجد رحلات قادمة بعد'), findsOneWidget);
  });
}
