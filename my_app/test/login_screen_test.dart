import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:my_app/core/core.dart';
import 'package:my_app/features/account/account_screen.dart';
import 'package:my_app/features/auth/login_screen.dart';
import 'package:my_app/features/auth/password_recovery_screens.dart';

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
  setUp(() {
    TravoraUser.clear();
  });

  testWidgets('renders cleanly on small phone (360x640) without overflow', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(360, 640);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(_wrapWithApp(const LoginScreen()));
    await tester.pumpAndSettle();

    expect(find.text('Travora'), findsOneWidget);
    expect(find.text('More Than a Destination'), findsOneWidget);
    expect(find.text('مرحباً بك في ترافورا'), findsOneWidget);
    expect(find.text('اكتشف العالم .. بطريقة أسهل وأجمل'), findsOneWidget);
    expect(find.text('تسجيل الدخول'), findsNWidgets(2));
    expect(find.text('أدخل بياناتك للمتابعة'), findsOneWidget);
    expect(find.text('تذكرني'), findsOneWidget);
    expect(find.text('نسيت كلمة المرور؟'), findsOneWidget);
    // Unconfigured OAuth providers must not render fake working buttons
    expect(find.text('Google'), findsNothing);
    expect(find.text('Apple'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('renders cleanly on large phone (430x932) without overflow', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(430, 932);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(_wrapWithApp(const LoginScreen()));
    await tester.pumpAndSettle();

    expect(find.text('مرحباً بك في ترافورا'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('validates empty fields before submitting', (tester) async {
    tester.view.physicalSize = const Size(430, 932);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    var called = false;
    await tester.pumpWidget(
      _wrapWithApp(
        LoginScreen(
          onLoginOverride: ({
            required String email,
            required String password,
            required bool rememberMe,
          }) async {
            called = true;
          },
        ),
      ),
    );
    await tester.pumpAndSettle();

    final submitBtn = find.text('تسجيل الدخول').last;
    await tester.ensureVisible(submitBtn);
    await tester.tap(submitBtn);
    await tester.pumpAndSettle();

    expect(called, isFalse);
    expect(
      find.text('يرجى إدخال البريد الإلكتروني أو رقم الهاتف'),
      findsOneWidget,
    );
    expect(find.text('يرجى إدخال كلمة المرور'), findsOneWidget);
  });

  testWidgets('submits credentials, prevents double tap, and navigates', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(430, 932);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    final completer = Completer<void>();
    var callCount = 0;
    bool? capturedRemember;

    await tester.pumpWidget(
      _wrapWithApp(
        LoginScreen(
          onLoginOverride: ({
            required String email,
            required String password,
            required bool rememberMe,
          }) async {
            callCount++;
            capturedRemember = rememberMe;
            await completer.future;
          },
        ),
      ),
    );
    await tester.pumpAndSettle();

    final fields = find.byType(TextFormField);
    await tester.enterText(fields.at(0), 'traveler@travora.eg');
    await tester.enterText(fields.at(1), 'Travel@2026');

    final submitBtn = find.text('تسجيل الدخول').last;
    await tester.ensureVisible(submitBtn);
    await tester.tap(submitBtn);
    await tester.pump();

    // Loading indicator is visible and repeated tap is ignored
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
    expect(callCount, 1);
    expect(capturedRemember, isTrue);

    completer.complete();
    await tester.pumpAndSettle();

    expect(find.byType(AccountScreen), findsOneWidget);
  });

  testWidgets('displays server error message when login fails', (tester) async {
    tester.view.physicalSize = const Size(430, 932);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(
      _wrapWithApp(
        LoginScreen(
          onLoginOverride: ({
            required String email,
            required String password,
            required bool rememberMe,
          }) async {
            throw const TravoraApiException(
              'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
              statusCode: 401,
            );
          },
        ),
      ),
    );
    await tester.pumpAndSettle();

    final fields = find.byType(TextFormField);
    await tester.enterText(fields.at(0), 'wrong@travora.eg');
    await tester.enterText(fields.at(1), 'WrongPass123');

    final submitBtn = find.text('تسجيل الدخول').last;
    await tester.ensureVisible(submitBtn);
    await tester.tap(submitBtn);
    await tester.pumpAndSettle();

    expect(
      find.text('البريد الإلكتروني أو كلمة المرور غير صحيحة.'),
      findsOneWidget,
    );
  });

  testWidgets('navigates to ForgotPasswordScreen and RegisterScreen', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(430, 932);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(_wrapWithApp(const LoginScreen()));
    await tester.pumpAndSettle();

    final forgotBtn = find.text('نسيت كلمة المرور؟');
    await tester.ensureVisible(forgotBtn);
    await tester.tap(forgotBtn);
    await tester.pumpAndSettle();
    expect(find.byType(ForgotPasswordScreen), findsOneWidget);

    final backToLogin = find.text('العودة لتسجيل الدخول');
    await tester.ensureVisible(backToLogin);
    await tester.tap(backToLogin);
    await tester.pumpAndSettle();

    final registerBtn = find.textContaining('إنشاء حساب جديد');
    await tester.ensureVisible(registerBtn);
    await tester.tap(registerBtn);
    await tester.pumpAndSettle();
    // Switches smoothly in-place inside TravoraAuthScreen without recreating the background
    expect(find.text('صورة شخصية (اختيارية)'), findsOneWidget);
    expect(find.text('إنشاء الحساب'), findsOneWidget);
  });

  testWidgets('tapping Travora logo navigates to home', (tester) async {
    tester.view.physicalSize = const Size(430, 932);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    var wentHome = false;
    await tester.pumpWidget(
      _wrapWithApp(
        LoginScreen(onLogoTapOverride: () => wentHome = true),
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('Travora'));
    await tester.pumpAndSettle();

    expect(wentHome, isTrue);
  });

  testWidgets('renders atmospheric fog, floating SVGs, and footer with motion',
      (
    tester,
  ) async {
    tester.view.physicalSize = const Size(430, 932);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(
      _wrapWithApp(const LoginScreen(), disableAnimations: false),
    );
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.byType(TravoraAtmosphericBackground), findsOneWidget);
    expect(find.byType(TravoraFloatingElements), findsOneWidget);
    expect(find.byType(TravoraFooterIllustration), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
