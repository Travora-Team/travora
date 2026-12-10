import 'package:flutter/material.dart';
import 'package:my_app/features/auth/widgets/login_background.dart';
import 'package:my_app/features/auth/widgets/login_text_field.dart';
import 'package:my_app/features/auth/widgets/social_login_buttons.dart';

class LoginForm extends StatelessWidget {
  final GlobalKey<FormState> formKey;
  final TextEditingController identifierController;
  final TextEditingController passwordController;
  final bool obscurePassword;
  final bool rememberMe;
  final bool isSubmitting;
  final String? serverError;
  final VoidCallback onTogglePassword;
  final ValueChanged<bool> onRememberMeChanged;
  final VoidCallback onForgotPassword;
  final VoidCallback onSubmit;
  final VoidCallback onCreateAccount;
  final VoidCallback? onGoogleTap;
  final VoidCallback? onAppleTap;
  final VoidCallback? onXTap;

  const LoginForm({
    super.key,
    required this.formKey,
    required this.identifierController,
    required this.passwordController,
    required this.obscurePassword,
    required this.rememberMe,
    required this.isSubmitting,
    required this.onTogglePassword,
    required this.onRememberMeChanged,
    required this.onForgotPassword,
    required this.onSubmit,
    required this.onCreateAccount,
    this.serverError,
    this.onGoogleTap,
    this.onAppleTap,
    this.onXTap,
  });

  String? _validateIdentifier(String? value) {
    final text = (value ?? '').trim();
    if (text.isEmpty) {
      return 'يرجى إدخال البريد الإلكتروني أو رقم الهاتف';
    }
    final isEmail = RegExp(
      r"^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$",
    ).hasMatch(text);
    final isPhone = RegExp(r'^\+?[0-9]{8,15}$').hasMatch(
      text.replaceAll(RegExp(r'[\s\-()]'), ''),
    );
    if (!isEmail && !isPhone) {
      return 'أدخل بريداً إلكترونياً صحيحاً أو رقم هاتف صالح';
    }
    return null;
  }

  String? _validatePassword(String? value) {
    if (value == null || value.isEmpty) {
      return 'يرجى إدخال كلمة المرور';
    }
    if (value.length < 6) {
      return 'كلمة المرور قصيرة جداً';
    }
    return null;
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(22, 26, 22, 22),
      decoration: BoxDecoration(
        color: TravoraLoginColors.surface,
        borderRadius: BorderRadius.circular(32),
        border: Border.all(
          color: TravoraLoginColors.border.withValues(alpha: 0.85),
          width: 1,
        ),
        boxShadow: const [
          BoxShadow(
            color: Color(0x16082F70),
            blurRadius: 32,
            offset: Offset(0, 14),
          ),
        ],
      ),
      child: AutofillGroup(
        child: Form(
          key: formKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text(
                'تسجيل الدخول',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 23,
                  fontWeight: FontWeight.w800,
                  color: TravoraLoginColors.deepNavy,
                ),
              ),
              const SizedBox(height: 6),
              const Text(
                'أدخل بياناتك للمتابعة',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 13.5,
                  fontWeight: FontWeight.w500,
                  color: TravoraLoginColors.mutedText,
                ),
              ),
              if (serverError != null && serverError!.isNotEmpty) ...[
                const SizedBox(height: 16),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 11,
                  ),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFFF1F2),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: const Color(0xFFFECDD3)),
                  ),
                  child: Row(
                    children: [
                      const Icon(
                        Icons.error_outline_rounded,
                        color: Color(0xFFC62828),
                        size: 18,
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          serverError!,
                          style: const TextStyle(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w600,
                            color: Color(0xFFB91C1C),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              const SizedBox(height: 20),

              // حقل البريد الإلكتروني أو رقم الهاتف
              LoginTextField(
                controller: identifierController,
                label: 'البريد الإلكتروني أو رقم الهاتف',
                hintText: 'البريد الإلكتروني أو رقم الهاتف',
                prefixIcon: Icons.mail_outline_rounded,
                keyboardType: TextInputType.emailAddress,
                textInputAction: TextInputAction.next,
                autofillHints: const [
                  AutofillHints.username,
                  AutofillHints.email,
                ],
                validator: _validateIdentifier,
                enabled: !isSubmitting,
              ),
              const SizedBox(height: 14),

              // حقل كلمة المرور
              LoginTextField(
                controller: passwordController,
                label: 'كلمة المرور',
                hintText: 'كلمة المرور',
                prefixIcon: Icons.lock_outline_rounded,
                obscureText: obscurePassword,
                keyboardType: TextInputType.visiblePassword,
                textInputAction: TextInputAction.done,
                autofillHints: const [AutofillHints.password],
                validator: _validatePassword,
                enabled: !isSubmitting,
                onFieldSubmitted: (_) {
                  if (!isSubmitting) onSubmit();
                },
                suffixIcon: IconButton(
                  tooltip: obscurePassword
                      ? 'إظهار كلمة المرور'
                      : 'إخفاء كلمة المرور',
                  onPressed: isSubmitting ? null : onTogglePassword,
                  icon: Icon(
                    obscurePassword
                        ? Icons.visibility_off_outlined
                        : Icons.visibility_outlined,
                    size: 20,
                    color: TravoraLoginColors.deepNavy,
                  ),
                ),
              ),
              const SizedBox(height: 10),

              // خيارات الحساب: تذكرني + نسيت كلمة المرور؟
              Wrap(
                alignment: WrapAlignment.spaceBetween,
                crossAxisAlignment: WrapCrossAlignment.center,
                spacing: 8,
                runSpacing: 4,
                children: [
                  InkWell(
                    onTap: isSubmitting
                        ? null
                        : () => onRememberMeChanged(!rememberMe),
                    borderRadius: BorderRadius.circular(10),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        vertical: 4,
                        horizontal: 2,
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          SizedBox(
                            width: 22,
                            height: 22,
                            child: Checkbox(
                              value: rememberMe,
                              onChanged: isSubmitting
                                  ? null
                                  : (v) => onRememberMeChanged(v ?? true),
                              activeColor: TravoraLoginColors.primary,
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(6),
                              ),
                              side: const BorderSide(
                                color: TravoraLoginColors.border,
                                width: 1.5,
                              ),
                              materialTapTargetSize:
                                  MaterialTapTargetSize.shrinkWrap,
                            ),
                          ),
                          const SizedBox(width: 8),
                          const Text(
                            'تذكرني',
                            style: TextStyle(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w600,
                              color: TravoraLoginColors.deepNavy,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  TextButton(
                    onPressed: isSubmitting ? null : onForgotPassword,
                    style: TextButton.styleFrom(
                      foregroundColor: TravoraLoginColors.primary,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 6,
                        vertical: 4,
                      ),
                      minimumSize: const Size(48, 36),
                    ),
                    child: const Text(
                      'نسيت كلمة المرور؟',
                      style: TextStyle(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w700,
                        decoration: TextDecoration.underline,
                        decorationColor: TravoraLoginColors.primary,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),

              // زر تسجيل الدخول المتدرج
              _PrimaryGradientLoginButton(
                isSubmitting: isSubmitting,
                onPressed: onSubmit,
              ),

              // أزرار تسجيل الدخول الاجتماعي (تظهر فقط للمزودين المهيّئين فعلياً)
              SocialLoginButtons(
                enabled: !isSubmitting,
                onGoogleTap: onGoogleTap,
                onAppleTap: onAppleTap,
                onXTap: onXTap,
              ),

              const SizedBox(height: 16),

              // زر إنشاء حساب جديد في أسفل البطاقة
              Material(
                color: TravoraLoginColors.pillSurface,
                borderRadius: BorderRadius.circular(26),
                child: InkWell(
                  onTap: isSubmitting ? null : onCreateAccount,
                  borderRadius: BorderRadius.circular(26),
                  child: Container(
                    height: 48,
                    alignment: Alignment.center,
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    child: const Text.rich(
                      TextSpan(
                        text: 'ليس لديك حساب؟ ',
                        style: TextStyle(
                          fontSize: 13.5,
                          fontWeight: FontWeight.w600,
                          color: TravoraLoginColors.deepNavy,
                        ),
                        children: [
                          TextSpan(
                            text: 'إنشاء حساب جديد',
                            style: TextStyle(
                              color: TravoraLoginColors.primary,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ],
                      ),
                      textAlign: TextAlign.center,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _PrimaryGradientLoginButton extends StatelessWidget {
  final bool isSubmitting;
  final VoidCallback onPressed;

  const _PrimaryGradientLoginButton({
    required this.isSubmitting,
    required this.onPressed,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 54,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(28),
        gradient: LinearGradient(
          begin: Alignment.centerRight,
          end: Alignment.centerLeft,
          colors: isSubmitting
              ? const [Color(0xFF7CB6EA), Color(0xFF6EA5E3)]
              : const [
                  TravoraLoginColors.primary,
                  Color(0xFF0084E0),
                  TravoraLoginColors.secondary,
                ],
        ),
        boxShadow: isSubmitting
            ? null
            : const [
                BoxShadow(
                  color: Color(0x400064C8),
                  blurRadius: 18,
                  offset: Offset(0, 8),
                ),
              ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: isSubmitting ? null : onPressed,
          borderRadius: BorderRadius.circular(28),
          child: Center(
            child: isSubmitting
                ? const SizedBox(
                    width: 22,
                    height: 22,
                    child: CircularProgressIndicator(
                      strokeWidth: 2.5,
                      valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                    ),
                  )
                : const Stack(
                    alignment: Alignment.center,
                    children: [
                      Text(
                        'تسجيل الدخول',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w800,
                          color: Colors.white,
                        ),
                      ),
                      Align(
                        alignment: Alignment.centerLeft,
                        child: Padding(
                          padding: EdgeInsets.only(left: 20),
                          child: Icon(
                            Icons.arrow_back_rounded,
                            color: Colors.white,
                            size: 20,
                          ),
                        ),
                      ),
                    ],
                  ),
          ),
        ),
      ),
    );
  }
}
