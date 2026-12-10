import 'package:flutter/material.dart';
import 'package:my_app/core/core.dart';
import 'package:my_app/features/account/account_screen.dart';
import 'package:my_app/features/auth/login_screen.dart';
import 'package:my_app/features/trips/share_trip_sheet.dart';

class ForgotPasswordScreen extends StatefulWidget {
  const ForgotPasswordScreen({super.key});
  @override
  State<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends State<ForgotPasswordScreen> {
  final emailController = TextEditingController();
  bool isSending = false;

  @override
  void dispose() {
    emailController.dispose();
    super.dispose();
  }

  Future<void> sendCode() async {
    if (isSending) return;
    final email = emailController.text.trim();
    if (email.isEmpty || !email.contains('@')) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('من فضلك أدخل بريد إلكتروني صحيح')),
      );
      return;
    }

    setState(() => isSending = true);
    try {
      final res = await TravoraAuthService.forgotPassword(email: email);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(res['message'] ?? 'تم إرسال رمز الاستعادة')),
      );
      Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => VerifyCodeScreen(
            email: email,
            isPasswordReset: true,
            devCode: res['devCode'],
          ),
        ),
      );
    } catch (err) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(err.toString()),
          backgroundColor: const Color(0xFFC62828),
        ),
      );
    } finally {
      if (mounted) setState(() => isSending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: backgroundColor,
      body: Directionality(
        textDirection: TextDirection.rtl,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 24, 20, 24),
          children: [
            const SizedBox(height: 10),
            const Center(
              child: Text(
                'نسيت كلمة المرور؟',
                style: TextStyle(
                  fontSize: 26,
                  fontWeight: FontWeight.bold,
                  color: textColor,
                ),
              ),
            ),
            const SizedBox(height: 10),
            const Center(
              child: Text(
                'أدخل بريدك وسنرسل رمز الاستعادة.',
                style: TextStyle(fontSize: 14, color: greyText),
              ),
            ),
            const SizedBox(height: 28),
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: whiteCard,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: lightBorder),
              ),
              child: Column(
                children: [
                  TextField(
                    controller: emailController,
                    keyboardType: TextInputType.emailAddress,
                    decoration: InputDecoration(
                      labelText: 'البريد الإلكتروني',
                      hintText: 'example@email.com',
                      labelStyle: const TextStyle(
                        color: greyText,
                        fontSize: 12,
                      ),
                      hintStyle: const TextStyle(color: greyText),
                      filled: true,
                      fillColor: whiteCard,
                      contentPadding: const EdgeInsets.symmetric(
                        horizontal: 16,
                        vertical: 18,
                      ),
                      enabledBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                        borderSide: const BorderSide(color: lightBorder),
                      ),
                      focusedBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                        borderSide: const BorderSide(color: navy, width: 1.5),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  SizedBox(
                    width: double.infinity,
                    height: 52,
                    child: ElevatedButton(
                      onPressed: isSending ? null : sendCode,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: navy,
                        foregroundColor: Colors.white,
                        elevation: 0,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                      child: Text(
                        isSending ? 'جاري الإرسال...' : 'إرسال رمز الاستعادة',
                        style: const TextStyle(fontWeight: FontWeight.bold),
                      ),
                    ),
                  ),
                  const SizedBox(height: 20),
                  TextButton(
                    onPressed: () => Navigator.pop(context),
                    child: const Text(
                      'العودة لتسجيل الدخول',
                      style: TextStyle(
                        color: navy,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ==================== صفحة التحقق من رمز OTP ====================

class VerifyCodeScreen extends StatefulWidget {
  final String email;
  final String? userId;
  final String channel;
  final String? devCode;
  final bool isPasswordReset;

  const VerifyCodeScreen({
    super.key,
    required this.email,
    this.userId,
    this.channel = 'EMAIL',
    this.devCode,
    this.isPasswordReset = false,
  });

  @override
  State<VerifyCodeScreen> createState() => _VerifyCodeScreenState();
}

class _VerifyCodeScreenState extends State<VerifyCodeScreen> {
  final List<TextEditingController> codeCtrls =
      List.generate(6, (_) => TextEditingController());
  final List<FocusNode> focuses = List.generate(6, (_) => FocusNode());
  bool isVerifying = false;
  String? activeDevCode;

  @override
  void initState() {
    super.initState();
    activeDevCode = widget.devCode;
  }

  @override
  void dispose() {
    for (final c in codeCtrls) {
      c.dispose();
    }
    for (final f in focuses) {
      f.dispose();
    }
    super.dispose();
  }

  String get code => codeCtrls.map((c) => c.text).join();

  void _fillCode(String value) {
    final clean = value.trim();
    for (var i = 0; i < 6 && i < clean.length; i++) {
      codeCtrls[i].text = clean[i];
    }
    setState(() {});
  }

  Future<void> _resend() async {
    try {
      if (widget.isPasswordReset) {
        final res = await TravoraAuthService.forgotPassword(email: widget.email);
        if (!mounted) return;
        setState(() => activeDevCode = res['devCode'] ?? activeDevCode);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('تم إعادة إرسال رمز الاستعادة')),
        );
      } else if (widget.userId != null && widget.userId!.isNotEmpty) {
        final newDev = await TravoraAuthService.resendOtp(
          userId: widget.userId!,
          channel: widget.channel,
          purpose: 'REGISTER',
        );
        if (!mounted) return;
        if (newDev != null) setState(() => activeDevCode = newDev);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('تم إعادة إرسال رمز التحقق')),
        );
      }
    } catch (err) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(err.toString()),
          backgroundColor: const Color(0xFFC62828),
        ),
      );
    }
  }

  Future<void> _activate() async {
    if (isVerifying) return;
    if (code.length != 6) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('اكتب الرمز كله - 6 أرقام')),
      );
      return;
    }

    if (widget.isPasswordReset) {
      Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => NewPasswordScreen(
            email: widget.email,
            code: code,
          ),
        ),
      );
      return;
    }

    if (widget.userId == null || widget.userId!.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('بيانات جلسة التحقق غير مكتملة')),
      );
      return;
    }

    setState(() => isVerifying = true);
    try {
      await TravoraAuthService.verifyRegistrationOtp(
        userId: widget.userId!,
        code: code,
        channel: widget.channel,
      );
      if (!mounted) return;
      Navigator.pushAndRemoveUntil(
        context,
        MaterialPageRoute(builder: (_) => const AccountScreen()),
        (r) => false,
      );
    } catch (err) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(err.toString()),
          backgroundColor: const Color(0xFFC62828),
        ),
      );
    } finally {
      if (mounted) setState(() => isVerifying = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        backgroundColor: backgroundColor,
        body: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                widget.isPasswordReset
                    ? 'تأكيد رمز الاستعادة'
                    : 'خطوة واحدة للانطلاق',
                style: const TextStyle(
                  fontSize: 24,
                  fontWeight: FontWeight.bold,
                  color: textColor,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                'أرسلنا رمز التحقق إلى ${widget.email}',
                style: const TextStyle(fontSize: 13, color: greyText),
              ),
              const SizedBox(height: 16),
              if (activeDevCode != null && activeDevCode!.isNotEmpty)
                Container(
                  width: double.infinity,
                  margin: const EdgeInsets.only(bottom: 14),
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 10,
                  ),
                  decoration: BoxDecoration(
                    color: lightBlueBg,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: lightBorder),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(
                          'رمز التحقق السريع: $activeDevCode',
                          style: const TextStyle(
                            fontWeight: FontWeight.bold,
                            color: navy,
                            fontSize: 13,
                          ),
                        ),
                      ),
                      TextButton(
                        onPressed: () => _fillCode(activeDevCode!),
                        child: const Text(
                          'تعبئة تلقائية',
                          style: TextStyle(fontWeight: FontWeight.bold),
                        ),
                      ),
                    ],
                  ),
                ),
              Center(
                child: Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: const Color(0xFFE8F5E9),
                    borderRadius: BorderRadius.circular(50),
                  ),
                  child: const Icon(
                    Icons.check,
                    color: Color(0xFF2E7D32),
                    size: 30,
                  ),
                ),
              ),
              const SizedBox(height: 16),
              const Center(
                child: Text(
                  'أدخل الرمز المكون من 6 أرقام',
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.bold,
                    color: textColor,
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Directionality(
                textDirection: TextDirection.ltr,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                  children: List.generate(
                    6,
                    (i) => SizedBox(
                      width: 48,
                      height: 56,
                      child: TextField(
                        controller: codeCtrls[i],
                        focusNode: focuses[i],
                        textAlign: TextAlign.center,
                        keyboardType: TextInputType.number,
                        maxLength: 1,
                        style: const TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.bold,
                          color: textColor,
                        ),
                        decoration: InputDecoration(
                          counterText: '',
                          filled: true,
                          fillColor: whiteCard,
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12),
                            borderSide: const BorderSide(color: lightBorder),
                          ),
                        ),
                        onChanged: (v) {
                          if (v.isNotEmpty && i < 5) {
                            focuses[i + 1].requestFocus();
                          }
                          if (v.isEmpty && i > 0) {
                            focuses[i - 1].requestFocus();
                          }
                        },
                      ),
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 12),
              const Center(
                child: Text(
                  'لم تصلك رسالة؟ يمكنك طلب رمز جديد',
                  style: TextStyle(fontSize: 12, color: greyText),
                ),
              ),
              const SizedBox(height: 4),
              Center(
                child: TextButton(
                  onPressed: _resend,
                  child: const Text(
                    'إعادة إرسال الرمز',
                    style: TextStyle(color: navy, fontWeight: FontWeight.bold),
                  ),
                ),
              ),
              const SizedBox(height: 16),
              SizedBox(
                width: double.infinity,
                height: 52,
                child: ElevatedButton(
                  onPressed: isVerifying ? null : _activate,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: navy,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                  child: Text(
                    isVerifying
                        ? 'جاري التحقق...'
                        : widget.isPasswordReset
                            ? 'المتابعة لتعيين كلمة المرور'
                            : 'تفعيل الحساب',
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                ),
              ),
              const SizedBox(height: 10),
              Center(
                child: TextButton(
                  onPressed: () => Navigator.push(
                    context,
                    MaterialPageRoute(builder: (_) => const LoginScreen()),
                  ),
                  child: const Text(
                    'العودة لتسجيل الدخول',
                    style: TextStyle(color: navy, fontWeight: FontWeight.bold),
                  ),
                ),
              ),
              const SizedBox(height: 6),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  TextButton(
                    onPressed: () => showTravoraCancellationPolicy(context),
                    child: const Text(
                      'الخصوصية',
                      style: TextStyle(
                        color: navy,
                        fontWeight: FontWeight.bold,
                        fontSize: 12,
                      ),
                    ),
                  ),
                  TextButton(
                    onPressed: () => showTravoraCancellationPolicy(context),
                    child: const Text(
                      'الشروط',
                      style: TextStyle(
                        color: navy,
                        fontWeight: FontWeight.bold,
                        fontSize: 12,
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class NewPasswordScreen extends StatefulWidget {
  final String? email;
  final String? code;

  const NewPasswordScreen({super.key, this.email, this.code});

  @override
  State<NewPasswordScreen> createState() => _NewPasswordScreenState();
}

class _NewPasswordScreenState extends State<NewPasswordScreen> {
  final passController = TextEditingController();
  final confirmController = TextEditingController();
  bool hide1 = true;
  bool hide2 = true;
  bool isSaving = false;

  @override
  void dispose() {
    passController.dispose();
    confirmController.dispose();
    super.dispose();
  }

  Future<void> savePassword() async {
    if (isSaving) return;
    if (passController.text.isEmpty || confirmController.text.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('من فضلك أدخل كلمة المرور')),
      );
      return;
    }
    if (passController.text.length < 8) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('كلمة المرور يجب أن تكون 8 أحرف على الأقل'),
        ),
      );
      return;
    }
    if (passController.text != confirmController.text) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('كلمتا المرور غير متطابقتين')),
      );
      return;
    }

    setState(() => isSaving = true);
    try {
      final msg = await TravoraAuthService.resetPassword(
        email: widget.email ?? '',
        code: widget.code ?? '',
        newPassword: passController.text,
      );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
      Navigator.pushAndRemoveUntil(
        context,
        MaterialPageRoute(builder: (_) => const LoginScreen()),
        (r) => false,
      );
    } catch (err) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(err.toString()),
          backgroundColor: const Color(0xFFC62828),
        ),
      );
    } finally {
      if (mounted) setState(() => isSaving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: backgroundColor,
      body: Directionality(
        textDirection: TextDirection.rtl,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 24, 20, 24),
          children: [
            const Center(
              child: Text(
                'كلمة مرور جديدة',
                style: TextStyle(
                  fontSize: 26,
                  fontWeight: FontWeight.bold,
                  color: textColor,
                ),
              ),
            ),
            const SizedBox(height: 10),
            const Center(
              child: Text(
                'أدخل كلمة المرور الجديدة لحسابك',
                style: TextStyle(fontSize: 13, color: greyText),
              ),
            ),
            const SizedBox(height: 24),
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: whiteCard,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: lightBorder),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'كلمة المرور',
                    style: TextStyle(
                      fontSize: 12,
                      color: textColor,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: passController,
                    obscureText: hide1,
                    decoration: InputDecoration(
                      hintText: '********',
                      filled: true,
                      fillColor: whiteCard,
                      suffixIcon: IconButton(
                        icon: Icon(
                          hide1
                              ? Icons.visibility_outlined
                              : Icons.visibility_off_outlined,
                          color: greyText,
                          size: 20,
                        ),
                        onPressed: () => setState(() => hide1 = !hide1),
                      ),
                      enabledBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                        borderSide: const BorderSide(color: lightBorder),
                      ),
                      focusedBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                        borderSide: const BorderSide(color: navy, width: 1.5),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  const Text(
                    'تأكيد كلمة المرور',
                    style: TextStyle(
                      fontSize: 12,
                      color: textColor,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: confirmController,
                    obscureText: hide2,
                    decoration: InputDecoration(
                      hintText: '********',
                      filled: true,
                      fillColor: whiteCard,
                      suffixIcon: IconButton(
                        icon: Icon(
                          hide2
                              ? Icons.visibility_outlined
                              : Icons.visibility_off_outlined,
                          color: greyText,
                          size: 20,
                        ),
                        onPressed: () => setState(() => hide2 = !hide2),
                      ),
                      enabledBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                        borderSide: const BorderSide(color: lightBorder),
                      ),
                      focusedBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                        borderSide: const BorderSide(color: navy, width: 1.5),
                      ),
                    ),
                  ),
                  const SizedBox(height: 20),
                  SizedBox(
                    width: double.infinity,
                    height: 52,
                    child: ElevatedButton(
                      onPressed: isSaving ? null : savePassword,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: navy,
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                      child: Text(
                        isSaving ? 'جاري الحفظ...' : 'حفظ كلمة المرور',
                        style: const TextStyle(fontWeight: FontWeight.bold),
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Center(
                    child: TextButton(
                      onPressed: () => Navigator.pushAndRemoveUntil(
                        context,
                        MaterialPageRoute(builder: (_) => const LoginScreen()),
                        (r) => false,
                      ),
                      child: const Text(
                        'العودة لتسجيل الدخول',
                        style: TextStyle(
                          color: navy,
                          fontWeight: FontWeight.bold,
                          fontSize: 12,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
