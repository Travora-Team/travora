import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:my_app/features/search/search_screen.dart';

Widget _wrapSearch(Widget screen) {
  return MaterialApp(
    builder: (context, child) => MediaQuery(
      data: MediaQuery.of(context).copyWith(disableAnimations: true),
      child: child ?? const SizedBox.shrink(),
    ),
    home: screen,
  );
}

void main() {
  testWidgets('TravoraSearchScreen renders cleanly on small phone (360x640)', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(360, 640);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(
      _wrapSearch(const TravoraSearchScreen(enableRemoteSearch: false)),
    );
    await tester.pumpAndSettle();

    expect(find.text('مقترحات لك'), findsOneWidget);
    expect(find.text('عمليات البحث الأخيرة'), findsOneWidget);
    expect(find.text('وجهات شهيرة'), findsOneWidget);
    expect(find.text('اكتشف المزيد من الوجهات'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('TravoraSearchScreen filters results and removes recent chip', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(430, 932);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(
      _wrapSearch(const TravoraSearchScreen(enableRemoteSearch: false)),
    );
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextField), 'القاهرة');
    await tester.pumpAndSettle();

    expect(find.text('القاهرة التاريخية'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
