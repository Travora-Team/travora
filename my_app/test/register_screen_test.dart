import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:my_app/core/core.dart';
import 'package:my_app/features/auth/password_recovery_screens.dart';
import 'package:my_app/features/auth/register_screen.dart';

Widget _wrapWithApp(Widget home, {bool disableAnimations = true}) {
  return MaterialApp(
    builder: (context, child) => MediaQuery(
      data: MediaQuery.of(context).copyWith(
        disableAnimations: disableAnimations,
      ),
      child: child ?? const SizedBox.shrink(),
    ),
    home: home,
  );
}

void main() {
  testWidgets('RegisterScreen renders cleanly on small phone (360x640)', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(360, 640);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(_wrapWithApp(const RegisterScreen()));
    await tester.pumpAndSettle();

    expect(find.text('Travora'), findsOneWidget);
    expect(find.text('إنشاء حساب جديد'), findsOneWidget);
    expect(find.text('انضم إلى مجتمع المسافرين واكتشف العالم'), findsOneWidget);
    expect(find.text('صورة شخصية (اختيارية)'), findsOneWidget);
    expect(find.text('إنشاء الحساب'), findsOneWidget);
    expect(find.byType(TravoraAtmosphericBackground), findsOneWidget);
    expect(find.byType(TravoraFloatingElements), findsOneWidget);
    expect(find.byType(TravoraFooterIllustration), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('RegisterScreen validates fields and navigates to OTP screen', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(430, 932);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(
      _wrapWithApp(
        RegisterScreen(
          onRegisterOverride: ({
            required String fullName,
            required String email,
            required String password,
            String? phoneNumber,
          }) async {
            return const TravoraRegisterResult(
              requiresOtp: true,
              userId: 'user-123',
              channel: 'EMAIL',
              devCode: '123456',
            );
          },
        ),
      ),
    );
    await tester.pumpAndSettle();

    final fields = find.byType(TextFormField);
    await tester.enterText(fields.at(0), 'أحمد محمد');
    await tester.enterText(fields.at(1), 'ahmed@travora.eg');
    await tester.enterText(fields.at(2), '+201012345678');
    await tester.enterText(fields.at(3), 'Travel@2026');
    await tester.enterText(fields.at(4), 'Travel@2026');

    final submitBtn = find.text('إنشاء الحساب');
    await tester.ensureVisible(submitBtn);
    await tester.tap(submitBtn);
    await tester.pumpAndSettle();

    expect(find.byType(VerifyCodeScreen), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('tapping Travora logo on RegisterScreen returns to home', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(430, 932);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    var wentHome = false;
    await tester.pumpWidget(
      _wrapWithApp(
        RegisterScreen(onLogoTapOverride: () => wentHome = true),
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('Travora'));
    await tester.pumpAndSettle();

    expect(wentHome, isTrue);
  });
}
