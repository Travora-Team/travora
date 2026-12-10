import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:my_app/features/reels/models/reel_models.dart';
import 'package:my_app/features/reels/reels_screen.dart';

List<ReelItem> _sampleReels() => [
      ReelItem(
        id: 'r1',
        titleAr: 'سهرة نيلية فاخرة',
        placeNameAr: 'مطعم سرايا النيل',
        cityNameAr: 'القاهرة',
        categoryAr: 'فخامة وضيافة',
        shortInfoAr: 'أجواء عشاء فاخرة مطلة على نهر النيل',
        tagsAr: 'مطاعم • النيل • ضيافة',
        authorName: 'سرايا النيل',
        authorHandle: '@saraya_nile',
        authorBadge: 'شريك معتمد',
        qualities: const ['360p', '480p', '720p'],
        rating: 4.9,
        estimatedBudgetEgp: 1200,
        bestTimeAr: '08:00 مساءً',
        viewsCount: 150,
        likesCount: 25,
        savesCount: 8,
        isLiked: false,
        isSaved: false,
      ),
      ReelItem(
        id: 'r2',
        titleAr: 'رحلة منطاد الأقصر',
        placeNameAr: 'وادي الملوك والمنطاد',
        cityNameAr: 'الأقصر',
        categoryAr: 'مغامرة وتاريخ',
        shortInfoAr: 'تحليق عند شروق الشمس فوق معابد الأقصر',
        tagsAr: 'منطاد • الأقصر • شروق',
        authorName: 'اكتشف الأقصر',
        authorHandle: '@luxor_sky',
        qualities: const ['720p'],
        rating: 5.0,
        estimatedBudgetEgp: 2500,
        viewsCount: 980,
        likesCount: 320,
        savesCount: 110,
        isLiked: false,
        isSaved: false,
      ),
    ];

ReelTripPlan _samplePlan() => const ReelTripPlan(
      days: 3,
      sourcePlaceAr: 'مطعم سرايا النيل',
      sourceCityAr: 'القاهرة',
      summaryAr: 'تمت مطابقة سمات الريل مع أفضل الفنادق والمطاعم في القاهرة.',
      extractedKeywords: ['النيل', 'مطاعم', 'فخامة'],
      recommendedServices: {
        'hotel': {
          'nameAr': 'فندق النيل ريتز كارلتون',
          'matchPercent': 96,
        },
      },
      itineraryDays: [
        ReelItineraryDay(
          dayNumber: 1,
          titleAr: 'اليوم الأول — سحر النيل',
          slots: [
            ReelItinerarySlot(
              time: '08:00 م',
              title: 'عشاء فاخر في سرايا النيل',
              type: 'ضيافة',
            ),
          ],
        ),
      ],
      totalEstimatedEgp: 4800,
      rawPlanJson: {},
    );

Widget _wrapScreen(Widget child) {
  return MaterialApp(
    builder: (context, navigator) => MediaQuery(
      data: MediaQuery.of(context).copyWith(disableAnimations: true),
      child: navigator ?? const SizedBox.shrink(),
    ),
    home: child,
  );
}

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  testWidgets(
      'renders on small phone (360x640) and large phone (430x932) without overflow',
      (tester) async {
    for (final size in [const Size(360, 640), const Size(430, 932)]) {
      tester.view.physicalSize = size;
      tester.view.devicePixelRatio = 1.0;

      await tester.pumpWidget(
        _wrapScreen(
          ReelsScreen(
            enableVideoPlayback: false,
            feedLoaderOverride: ({int offset = 0}) async => ReelsFeedPage(
              reels: _sampleReels(),
              hasMore: false,
              nextOffset: 2,
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Travora Reels'), findsOneWidget);
      expect(find.text('لك'), findsOneWidget);
      expect(find.text('الرائج'), findsOneWidget);
      expect(find.text('مطعم سرايا النيل'), findsOneWidget);
      expect(find.text('HD'), findsOneWidget);
      expect(find.text('ابنِ خطة رحلة ذكية من هذا الريل'), findsOneWidget);
      expect(tester.takeException(), isNull);
    }

    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });
  });

  testWidgets(
      'toggles like and save interactions and switches to trending feed',
      (tester) async {
    final actions = <String>[];
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1.0;

    await tester.pumpWidget(
      _wrapScreen(
        ReelsScreen(
          enableVideoPlayback: false,
          feedLoaderOverride: ({int offset = 0}) async => ReelsFeedPage(
            reels: _sampleReels(),
            hasMore: false,
            nextOffset: 2,
          ),
          interactionOverride: (id, action) async {
            actions.add('$id:$action');
          },
        ),
      ),
    );
    await tester.pumpAndSettle();

    // إعجاب
    await tester.tap(find.byKey(const ValueKey('reel_like_r1')));
    await tester.pumpAndSettle();
    expect(find.text('26'), findsOneWidget);
    expect(actions, contains('r1:like'));

    // حفظ في المفضلة
    await tester.tap(find.byKey(const ValueKey('reel_save_r1')));
    await tester.pumpAndSettle();
    expect(find.text('9'), findsOneWidget);
    expect(actions, contains('r1:save'));

    // التبديل إلى "الرائج" -> يصبح ريل الأقصر الأكثر مشاهدة هو الأول
    await tester.tap(find.byKey(const ValueKey('reels_mode_trending')));
    await tester.pumpAndSettle();
    expect(find.text('وادي الملوك والمنطاد'), findsOneWidget);

    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });
  });

  testWidgets('opens smart TF-IDF trip plan sheet from reel CTA',
      (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1.0;

    await tester.pumpWidget(
      _wrapScreen(
        ReelsScreen(
          enableVideoPlayback: false,
          feedLoaderOverride: ({int offset = 0}) async => ReelsFeedPage(
            reels: _sampleReels(),
            hasMore: false,
            nextOffset: 2,
          ),
          planLoaderOverride: (id, days) async => _samplePlan(),
        ),
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.byKey(const ValueKey('reel_build_plan_cta_r1')));
    await tester.pumpAndSettle();

    expect(find.text('خطتك إلى «مطعم سرايا النيل»'), findsOneWidget);
    expect(find.text('فندق النيل ريتز كارلتون'), findsOneWidget);
    expect(find.text('اليوم الأول — سحر النيل'), findsOneWidget);
    expect(
      find.byKey(const ValueKey('save_reel_plan_button')),
      findsOneWidget,
    );

    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });
  });
}
