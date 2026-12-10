import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'package:my_app/app/shell/travora_shell.dart';
import 'package:my_app/core/core.dart';
import 'package:my_app/features/account/account_screen.dart';
import 'package:my_app/features/auth/password_recovery_screens.dart';
import 'package:my_app/features/auth/widgets/login_background.dart';
import 'package:my_app/features/auth/widgets/login_form.dart';
import 'package:my_app/features/auth/widgets/login_header.dart';
import 'package:my_app/features/auth/widgets/register_form.dart';
import 'package:my_app/features/trips/share_trip_sheet.dart';

enum TravoraAuthMode { login, register }

/// شاشة مصادقة موحدة لتسجيل الدخول وإنشاء الحساب.
/// تُرسم الخلفية الجوية وصورة الهيرو والزخارف مرة واحدة فقط،
/// ويتغير محتوى النموذج والمتغيرات بسلاسة دون إعادة بناء الشاشة بالكامل.
class TravoraAuthScreen extends StatefulWidget {
  final TravoraAuthMode initialMode;
  final Future<void> Function({
    required String email,
    required String password,
    required bool rememberMe,
  })? onLoginOverride;
  final Future<TravoraRegisterResult> Function({
    required String fullName,
    required String email,
    required String password,
    String? phoneNumber,
  })? onRegisterOverride;
  final VoidCallback? onLogoTapOverride;

  const TravoraAuthScreen({
    super.key,
    this.initialMode = TravoraAuthMode.login,
    this.onLoginOverride,
    this.onRegisterOverride,
    this.onLogoTapOverride,
  });

  @override
  State<TravoraAuthScreen> createState() => _TravoraAuthScreenState();
}

class _TravoraAuthScreenState extends State<TravoraAuthScreen> {
  late TravoraAuthMode _mode;

  final GlobalKey<FormState> _loginFormKey = GlobalKey<FormState>();
  final GlobalKey<FormState> _registerFormKey = GlobalKey<FormState>();

  final TextEditingController _nameController = TextEditingController();
  final TextEditingController _identifierController = TextEditingController();
  final TextEditingController _phoneController = TextEditingController();
  final TextEditingController _passwordController = TextEditingController();
  final TextEditingController _confirmPasswordController =
      TextEditingController();

  static const List<Color> _avatarTints = [
    Color(0xFF0064C8),
    Color(0xFF0099E5),
    Color(0xFF082F70),
    Color(0xFF00BCE8),
  ];

  int _avatarTintIndex = 0;
  bool _obscurePassword = true;
  bool _obscureConfirmPassword = true;
  bool _rememberMe = true;
  bool _acceptedTerms = true;
  bool _isSubmitting = false;
  String? _serverError;

  @override
  void initState() {
    super.initState();
    _mode = widget.initialMode;
  }

  @override
  void dispose() {
    _nameController.dispose();
    _identifierController.dispose();
    _phoneController.dispose();
    _passwordController.dispose();
    _confirmPasswordController.dispose();
    super.dispose();
  }

  bool get _isLogin => _mode == TravoraAuthMode.login;

  void _switchMode(TravoraAuthMode target) {
    if (_mode == target || _isSubmitting) return;
    FocusScope.of(context).unfocus();
    setState(() {
      _mode = target;
      _serverError = null;
    });
  }

  void _goHome() {
    if (widget.onLogoTapOverride != null) {
      widget.onLogoTapOverride!();
      return;
    }
    Navigator.of(context, rootNavigator: true).pushAndRemoveUntil(
      MaterialPageRoute(builder: (_) => const TravoraShell(initialTab: 4)),
      (route) => false,
    );
  }

  void _openForgotPassword() {
    Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => const ForgotPasswordScreen()),
    );
  }

  void _pickAvatarStyle() {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (sheetCtx) => Directionality(
        textDirection: TextDirection.rtl,
        child: Container(
          padding: const EdgeInsets.all(20),
          decoration: const BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text(
                'اختر لون الصورة الشخصية',
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w800,
                  color: TravoraLoginColors.deepNavy,
                ),
              ),
              const SizedBox(height: 6),
              const Text(
                'يمكنك رفع صورة مخصصة لاحقاً من صفحة حسابي',
                style: TextStyle(
                  fontSize: 12.5,
                  color: TravoraLoginColors.mutedText,
                ),
              ),
              const SizedBox(height: 16),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                children: List.generate(_avatarTints.length, (i) {
                  final color = _avatarTints[i];
                  final selected = i == _avatarTintIndex;
                  return GestureDetector(
                    onTap: () {
                      setState(() => _avatarTintIndex = i);
                      Navigator.pop(sheetCtx);
                    },
                    child: Container(
                      width: 54,
                      height: 54,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: color.withValues(alpha: 0.16),
                        border: Border.all(
                          color: selected ? color : Colors.transparent,
                          width: 2.5,
                        ),
                      ),
                      child: Icon(Icons.person_rounded, color: color, size: 30),
                    ),
                  );
                }),
              ),
              const SizedBox(height: 12),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _handleLogin() async {
    if (_isSubmitting) return;
    FocusScope.of(context).unfocus();

    final isValid = _loginFormKey.currentState?.validate() ?? false;
    if (!isValid) return;

    setState(() {
      _isSubmitting = true;
      _serverError = null;
    });

    try {
      final email = _identifierController.text.trim();
      final password = _passwordController.text;

      if (widget.onLoginOverride != null) {
        await widget.onLoginOverride!(
          email: email,
          password: password,
          rememberMe: _rememberMe,
        );
      } else {
        await TravoraAuthService.login(
          email: email,
          password: password,
          rememberMe: _rememberMe,
        );
      }

      TextInput.finishAutofillContext();
      if (!mounted) return;

      if (widget.onLoginOverride != null) {
        Navigator.pushAndRemoveUntil(
          context,
          MaterialPageRoute(builder: (_) => const AccountScreen()),
          (route) => false,
        );
      } else {
        Navigator.of(context, rootNavigator: true).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const TravoraShell(initialTab: 0)),
          (route) => false,
        );
      }
    } catch (err) {
      if (!mounted) return;
      setState(() => _serverError = err.toString());
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  Future<void> _handleRegister() async {
    if (_isSubmitting) return;
    FocusScope.of(context).unfocus();

    final isValid = _registerFormKey.currentState?.validate() ?? false;
    if (!isValid) return;

    if (!_acceptedTerms) {
      setState(() {
        _serverError =
            'يرجى الموافقة على الشروط والأحكام وسياسة الخصوصية أولاً.';
      });
      return;
    }

    setState(() {
      _isSubmitting = true;
      _serverError = null;
    });

    try {
      final fullName = _nameController.text.trim();
      final email = _identifierController.text.trim();
      final phone = _phoneController.text.trim();
      final password = _passwordController.text;

      final result = widget.onRegisterOverride != null
          ? await widget.onRegisterOverride!(
              fullName: fullName,
              email: email,
              password: password,
              phoneNumber: phone.isEmpty ? null : phone,
            )
          : await TravoraAuthService.register(
              fullName: fullName,
              email: email,
              password: password,
              phoneNumber: phone.isEmpty ? null : phone,
            );

      TextInput.finishAutofillContext();
      if (!mounted) return;

      if (result.requiresOtp && result.userId.isNotEmpty) {
        Navigator.push(
          context,
          MaterialPageRoute(
            builder: (_) => VerifyCodeScreen(
              email: email,
              userId: result.userId,
              channel: result.channel,
              devCode: result.devCode,
            ),
          ),
        );
      } else if (widget.onRegisterOverride != null) {
        Navigator.pushAndRemoveUntil(
          context,
          MaterialPageRoute(builder: (_) => const AccountScreen()),
          (r) => false,
        );
      } else {
        Navigator.of(context, rootNavigator: true).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const TravoraShell(initialTab: 0)),
          (r) => false,
        );
      }
    } catch (err) {
      if (!mounted) return;
      setState(() => _serverError = err.toString());
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final headerTitle = _isLogin ? 'مرحباً بك في ترافورا' : 'إنشاء حساب جديد';
    final headerSubtitle = _isLogin
        ? 'اكتشف العالم .. بطريقة أسهل وأجمل'
        : 'انضم إلى مجتمع المسافرين واكتشف العالم';

    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        backgroundColor: TravoraLoginColors.background,
        body: GestureDetector(
          onTap: () => FocusScope.of(context).unfocus(),
          behavior: HitTestBehavior.translucent,
          child: TravoraAtmosphericBackground(
            child: LayoutBuilder(
              builder: (context, constraints) {
                final bool isCompact = constraints.maxHeight < 700;
                final double horizontalPadding =
                    constraints.maxWidth < 360 ? 14 : 20;

                return Stack(
                  children: [
                    // طبقات الزخرفة الثابتة — لا يُعاد بناؤها عند التبديل بين الدخول والتسجيل
                    const Positioned.fill(
                      child: TravoraFloatingElements(),
                    ),
                    const Positioned(
                      left: 0,
                      right: 0,
                      bottom: 0,
                      child: TravoraFooterIllustration(),
                    ),

                    Positioned.fill(
                      child: SingleChildScrollView(
                        keyboardDismissBehavior:
                            ScrollViewKeyboardDismissBehavior.onDrag,
                        physics: const BouncingScrollPhysics(),
                        child: ConstrainedBox(
                          constraints: BoxConstraints(
                            minHeight: constraints.maxHeight,
                          ),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  // الهيرو المشترك — يتغير العنوان والوصف فقط
                                  LoginHeader(
                                    isCompact: isCompact,
                                    onLogoTap: _goHome,
                                    title: headerTitle,
                                    subtitle: headerSubtitle,
                                  ),
                                  Transform.translate(
                                    offset: Offset(0, _isLogin ? -24 : -48),
                                    child: Center(
                                      child: ConstrainedBox(
                                        constraints: const BoxConstraints(
                                          maxWidth: 460,
                                        ),
                                        child: Padding(
                                          padding: EdgeInsets.symmetric(
                                            horizontal: horizontalPadding,
                                          ),
                                          child: AnimatedSize(
                                            duration: const Duration(
                                              milliseconds: 260,
                                            ),
                                            curve: Curves.easeOutCubic,
                                            alignment: Alignment.topCenter,
                                            child: AnimatedSwitcher(
                                              duration: const Duration(
                                                milliseconds: 220,
                                              ),
                                              switchInCurve: Curves.easeOut,
                                              switchOutCurve: Curves.easeIn,
                                              child: _isLogin
                                                  ? LoginForm(
                                                      key: const ValueKey(
                                                        'auth_login_form',
                                                      ),
                                                      formKey: _loginFormKey,
                                                      identifierController:
                                                          _identifierController,
                                                      passwordController:
                                                          _passwordController,
                                                      obscurePassword:
                                                          _obscurePassword,
                                                      rememberMe: _rememberMe,
                                                      isSubmitting:
                                                          _isSubmitting,
                                                      serverError: _serverError,
                                                      onTogglePassword: () =>
                                                          setState(
                                                        () => _obscurePassword =
                                                            !_obscurePassword,
                                                      ),
                                                      onRememberMeChanged:
                                                          (value) => setState(
                                                        () =>
                                                            _rememberMe = value,
                                                      ),
                                                      onForgotPassword:
                                                          _openForgotPassword,
                                                      onSubmit: _handleLogin,
                                                      onCreateAccount: () =>
                                                          _switchMode(
                                                        TravoraAuthMode
                                                            .register,
                                                      ),
                                                    )
                                                  : RegisterForm(
                                                      key: const ValueKey(
                                                        'auth_register_form',
                                                      ),
                                                      formKey: _registerFormKey,
                                                      nameController:
                                                          _nameController,
                                                      emailController:
                                                          _identifierController,
                                                      phoneController:
                                                          _phoneController,
                                                      passwordController:
                                                          _passwordController,
                                                      confirmPasswordController:
                                                          _confirmPasswordController,
                                                      obscurePassword:
                                                          _obscurePassword,
                                                      obscureConfirmPassword:
                                                          _obscureConfirmPassword,
                                                      acceptedTerms:
                                                          _acceptedTerms,
                                                      isSubmitting:
                                                          _isSubmitting,
                                                      serverError: _serverError,
                                                      avatarTint: _avatarTints[
                                                          _avatarTintIndex],
                                                      onPickAvatar:
                                                          _pickAvatarStyle,
                                                      onTogglePassword: () =>
                                                          setState(
                                                        () => _obscurePassword =
                                                            !_obscurePassword,
                                                      ),
                                                      onToggleConfirmPassword:
                                                          () => setState(
                                                        () => _obscureConfirmPassword =
                                                            !_obscureConfirmPassword,
                                                      ),
                                                      onAcceptedTermsChanged:
                                                          (val) => setState(
                                                        () => _acceptedTerms =
                                                            val,
                                                      ),
                                                      onOpenTerms: () =>
                                                          showTravoraCancellationPolicy(
                                                        context,
                                                      ),
                                                      onSubmit: _handleRegister,
                                                      onBackToLogin: () =>
                                                          _switchMode(
                                                        TravoraAuthMode.login,
                                                      ),
                                                    ),
                                            ),
                                          ),
                                        ),
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                              const SafeArea(
                                top: false,
                                child: SizedBox(height: 14),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ],
                );
              },
            ),
          ),
        ),
      ),
    );
  }
}
