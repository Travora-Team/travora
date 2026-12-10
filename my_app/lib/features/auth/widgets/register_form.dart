import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:my_app/features/auth/widgets/login_background.dart';
import 'package:my_app/features/auth/widgets/login_text_field.dart';
import 'package:my_app/features/auth/widgets/social_login_buttons.dart';

class RegisterForm extends StatelessWidget {
  final GlobalKey<FormState> formKey;
  final TextEditingController nameController;
  final TextEditingController emailController;
  final TextEditingController phoneController;
  final TextEditingController passwordController;
  final TextEditingController confirmPasswordController;
  final bool obscurePassword;
  final bool obscureConfirmPassword;
  final bool acceptedTerms;
  final bool isSubmitting;
  final String? serverError;
  final Color avatarTint;
  final VoidCallback onPickAvatar;
  final VoidCallback onTogglePassword;
  final VoidCallback onToggleConfirmPassword;
  final ValueChanged<bool> onAcceptedTermsChanged;
  final VoidCallback onOpenTerms;
  final VoidCallback onSubmit;
  final VoidCallback onBackToLogin;
  final VoidCallback? onGoogleTap;
  final VoidCallback? onAppleTap;
  final VoidCallback? onXTap;

  const RegisterForm({
    super.key,
    required this.formKey,
    required this.nameController,
    required this.emailController,
    required this.phoneController,
    required this.passwordController,
    required this.confirmPasswordController,
    required this.obscurePassword,
    required this.obscureConfirmPassword,
    required this.acceptedTerms,
    required this.isSubmitting,
    required this.avatarTint,
    required this.onPickAvatar,
    required this.onTogglePassword,
    required this.onToggleConfirmPassword,
    required this.onAcceptedTermsChanged,
    required this.onOpenTerms,
    required this.onSubmit,
    required this.onBackToLogin,
    this.serverError,
    this.onGoogleTap,
    this.onAppleTap,
    this.onXTap,
  });

  String? _validateName(String? value) {
    final text = (value ?? '').trim();
    if (text.isEmpty) return 'يرجى إدخال الاسم الكامل';
    if (text.length < 3) return 'الاسم يجب أن يكون 3 أحرف على الأقل';
    return null;
  }

  String? _validateEmail(String? value) {
    final text = (value ?? '').trim();
    if (text.isEmpty) return 'يرجى إدخال البريد الإلكتروني';
    final isEmail = RegExp(
      r"^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$",
    ).hasMatch(text);
    if (!isEmail) return 'صيغة البريد الإلكتروني غير صحيحة';
    return null;
  }

  String? _validatePhone(String? value) {
    final text = (value ?? '').trim();
    if (text.isEmpty) return null; // اختياري عند التفعيل بالبريد
    final clean = text.replaceAll(RegExp(r'[\s\-()]'), '');
    if (!RegExp(r'^\+?[0-9]{8,15}$').hasMatch(clean)) {
      return 'أدخل رقم هاتف صحيح مثل +2010...';
    }
    return null;
  }

  String? _validatePassword(String? value) {
    final text = value ?? '';
    if (text.isEmpty) return 'يرجى إدخال كلمة المرور';
    if (text.length < 8) return 'كلمة المرور يجب أن تكون 8 أحرف على الأقل';
    final hasUpper = RegExp(r'[A-Z]').hasMatch(text);
    final hasLower = RegExp(r'[a-z]').hasMatch(text);
    final hasNumber = RegExp(r'[0-9]').hasMatch(text);
    if (!hasUpper || !hasLower || !hasNumber) {
      return 'يجب أن تحتوي على حرف كبير وصغير ورقم';
    }
    return null;
  }

  String? _validateConfirmPassword(String? value) {
    if (value == null || value.isEmpty) return 'يرجى تأكيد كلمة المرور';
    if (value != passwordController.text) return 'كلمتا المرور غير متطابقتين';
    return null;
  }

  @override
  Widget build(BuildContext context) {
    return Stack(
      clipBehavior: Clip.none,
      alignment: Alignment.topCenter,
      children: [
        // البطاقة البيضاء الرئيسية
        Container(
          width: double.infinity,
          margin: const EdgeInsets.only(top: 42),
          padding: const EdgeInsets.fromLTRB(22, 54, 22, 22),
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
                    'صورة شخصية (اختيارية)',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w700,
                      color: TravoraLoginColors.deepNavy,
                    ),
                  ),
                  if (serverError != null && serverError!.isNotEmpty) ...[
                    const SizedBox(height: 14),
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
                  const SizedBox(height: 16),

                  // 1. الاسم الكامل
                  LoginTextField(
                    controller: nameController,
                    label: 'الاسم الكامل',
                    hintText: 'الاسم الكامل',
                    prefixIcon: Icons.person_outline_rounded,
                    keyboardType: TextInputType.name,
                    textInputAction: TextInputAction.next,
                    autofillHints: const [AutofillHints.name],
                    validator: _validateName,
                    enabled: !isSubmitting,
                  ),
                  const SizedBox(height: 12),

                  // 2. البريد الإلكتروني
                  LoginTextField(
                    controller: emailController,
                    label: 'البريد الإلكتروني',
                    hintText: 'البريد الإلكتروني',
                    prefixIcon: Icons.mail_outline_rounded,
                    keyboardType: TextInputType.emailAddress,
                    textInputAction: TextInputAction.next,
                    autofillHints: const [AutofillHints.email],
                    validator: _validateEmail,
                    enabled: !isSubmitting,
                  ),
                  const SizedBox(height: 12),

                  // 3. رقم الهاتف
                  LoginTextField(
                    controller: phoneController,
                    label: 'رقم الهاتف',
                    hintText: 'رقم الهاتف',
                    prefixIcon: Icons.phone_outlined,
                    keyboardType: TextInputType.phone,
                    textInputAction: TextInputAction.next,
                    autofillHints: const [AutofillHints.telephoneNumber],
                    validator: _validatePhone,
                    enabled: !isSubmitting,
                  ),
                  const SizedBox(height: 12),

                  // 4. كلمة المرور
                  LoginTextField(
                    controller: passwordController,
                    label: 'كلمة المرور',
                    hintText: 'كلمة المرور',
                    prefixIcon: Icons.lock_outline_rounded,
                    obscureText: obscurePassword,
                    keyboardType: TextInputType.visiblePassword,
                    textInputAction: TextInputAction.next,
                    autofillHints: const [AutofillHints.newPassword],
                    validator: _validatePassword,
                    enabled: !isSubmitting,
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
                  const SizedBox(height: 12),

                  // 5. تأكيد كلمة المرور
                  LoginTextField(
                    controller: confirmPasswordController,
                    label: 'تأكيد كلمة المرور',
                    hintText: 'تأكيد كلمة المرور',
                    prefixIcon: Icons.lock_outline_rounded,
                    obscureText: obscureConfirmPassword,
                    keyboardType: TextInputType.visiblePassword,
                    textInputAction: TextInputAction.done,
                    autofillHints: const [AutofillHints.newPassword],
                    validator: _validateConfirmPassword,
                    enabled: !isSubmitting,
                    onFieldSubmitted: (_) {
                      if (!isSubmitting) onSubmit();
                    },
                    suffixIcon: IconButton(
                      tooltip: obscureConfirmPassword
                          ? 'إظهار كلمة المرور'
                          : 'إخفاء كلمة المرور',
                      onPressed: isSubmitting ? null : onToggleConfirmPassword,
                      icon: Icon(
                        obscureConfirmPassword
                            ? Icons.visibility_off_outlined
                            : Icons.visibility_outlined,
                        size: 20,
                        color: TravoraLoginColors.deepNavy,
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),

                  // 6. الموافقة على الشروط وسياسة الخصوصية
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      SizedBox(
                        width: 24,
                        height: 24,
                        child: Checkbox(
                          value: acceptedTerms,
                          onChanged: isSubmitting
                              ? null
                              : (v) => onAcceptedTermsChanged(v ?? false),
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
                      Expanded(
                        child: Text.rich(
                          TextSpan(
                            text: 'أوافق على ',
                            style: const TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w600,
                              color: TravoraLoginColors.deepNavy,
                            ),
                            children: [
                              TextSpan(
                                text: 'الشروط والأحكام',
                                style: const TextStyle(
                                  color: TravoraLoginColors.primary,
                                  fontWeight: FontWeight.w700,
                                  decoration: TextDecoration.underline,
                                  decorationColor: TravoraLoginColors.primary,
                                ),
                                recognizer: TapGestureRecognizer()
                                  ..onTap = onOpenTerms,
                              ),
                              const TextSpan(text: ' و'),
                              TextSpan(
                                text: 'سياسة الخصوصية',
                                style: const TextStyle(
                                  color: TravoraLoginColors.primary,
                                  fontWeight: FontWeight.w700,
                                  decoration: TextDecoration.underline,
                                  decorationColor: TravoraLoginColors.primary,
                                ),
                                recognizer: TapGestureRecognizer()
                                  ..onTap = onOpenTerms,
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),

                  // 7. زر إنشاء الحساب المتدرج
                  _RegisterGradientButton(
                    isSubmitting: isSubmitting,
                    onPressed: onSubmit,
                  ),

                  // 8. أزرار التسجيل الاجتماعي (تظهر فقط للمزودين المهيّئين فعلياً)
                  SocialLoginButtons(
                    enabled: !isSubmitting,
                    onGoogleTap: onGoogleTap,
                    onAppleTap: onAppleTap,
                    onXTap: onXTap,
                  ),

                  const SizedBox(height: 14),

                  // 9. رابط العودة لتسجيل الدخول
                  Material(
                    color: TravoraLoginColors.pillSurface,
                    borderRadius: BorderRadius.circular(26),
                    child: InkWell(
                      onTap: isSubmitting ? null : onBackToLogin,
                      borderRadius: BorderRadius.circular(26),
                      child: Container(
                        height: 46,
                        alignment: Alignment.center,
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        child: const Text.rich(
                          TextSpan(
                            text: 'لديك حساب بالفعل؟ ',
                            style: TextStyle(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w600,
                              color: TravoraLoginColors.deepNavy,
                            ),
                            children: [
                              TextSpan(
                                text: 'تسجيل الدخول',
                                style: TextStyle(
                                  color: TravoraLoginColors.primary,
                                  fontWeight: FontWeight.w800,
                                  decoration: TextDecoration.underline,
                                  decorationColor: TravoraLoginColors.primary,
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
        ),

        // الصورة الشخصية الاختيارية المتداخلة مع أعلى البطاقة
        Positioned(
          top: 0,
          child: Semantics(
            button: true,
            label: 'اختيار صورة شخصية اختيارية',
            child: GestureDetector(
              onTap: isSubmitting ? null : onPickAvatar,
              child: Stack(
                clipBehavior: Clip.none,
                children: [
                  Container(
                    width: 86,
                    height: 86,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: avatarTint.withValues(alpha: 0.16),
                      border: Border.all(color: Colors.white, width: 4),
                      boxShadow: const [
                        BoxShadow(
                          color: Color(0x1F082F70),
                          blurRadius: 16,
                          offset: Offset(0, 6),
                        ),
                      ],
                    ),
                    child: Icon(
                      Icons.person_rounded,
                      size: 46,
                      color: avatarTint,
                    ),
                  ),
                  Positioned(
                    bottom: 2,
                    left: -2,
                    child: Container(
                      width: 28,
                      height: 28,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: TravoraLoginColors.primary,
                        border: Border.all(color: Colors.white, width: 2.2),
                      ),
                      child: const Icon(
                        Icons.camera_alt_outlined,
                        size: 14,
                        color: Colors.white,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class _RegisterGradientButton extends StatelessWidget {
  final bool isSubmitting;
  final VoidCallback onPressed;

  const _RegisterGradientButton({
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
                        'إنشاء الحساب',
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
