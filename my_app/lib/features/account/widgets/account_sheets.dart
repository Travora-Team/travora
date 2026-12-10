import 'package:flutter/material.dart';
import 'package:my_app/core/core.dart';
import 'package:my_app/features/account/widgets/account_palette.dart';

InputDecoration _accountFieldDecoration({
  required String label,
  required IconData icon,
  String? hint,
}) {
  return InputDecoration(
    labelText: label,
    hintText: hint,
    prefixIcon: Icon(icon, color: AccountPalette.primaryBlue, size: 20),
    filled: true,
    fillColor: AccountPalette.lightBlue,
    border: OutlineInputBorder(
      borderRadius: BorderRadius.circular(14),
      borderSide: const BorderSide(color: AccountPalette.border),
    ),
    enabledBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(14),
      borderSide: const BorderSide(color: AccountPalette.border),
    ),
    focusedBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(14),
      borderSide: const BorderSide(
        color: AccountPalette.primaryBlue,
        width: 1.4,
      ),
    ),
  );
}

/// نافذة تعديل الملف الشخصي المرتبطة بـ PATCH /api/traveler/profile
class EditProfileSheet extends StatefulWidget {
  final BuildContext parentContext;
  final VoidCallback onSaved;

  const EditProfileSheet({
    super.key,
    required this.parentContext,
    required this.onSaved,
  });

  @override
  State<EditProfileSheet> createState() => _EditProfileSheetState();
}

class _EditProfileSheetState extends State<EditProfileSheet> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _nameCtrl;
  late final TextEditingController _phoneCtrl;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _nameCtrl = TextEditingController(text: TravoraUser.name);
    _phoneCtrl = TextEditingController(text: TravoraUser.phone);
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _phoneCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!(_formKey.currentState?.validate() ?? false) || _saving) return;
    setState(() => _saving = true);
    try {
      await TravoraAuthService.updateProfile(
        fullName: _nameCtrl.text.trim(),
        phone: _phoneCtrl.text.trim().isEmpty ? null : _phoneCtrl.text.trim(),
      );
      if (mounted) Navigator.pop(context);
      widget.onSaved();
      if (widget.parentContext.mounted) {
        ScaffoldMessenger.of(widget.parentContext).showSnackBar(
          const SnackBar(
            content: Text('تم تحديث بيانات الملف الشخصي بنجاح'),
          ),
        );
      }
    } catch (err) {
      if (!mounted) return;
      setState(() => _saving = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(err.toString()),
          backgroundColor: AccountPalette.danger,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(
        bottom: MediaQuery.of(context).viewInsets.bottom,
      ),
      child: Container(
        padding: const EdgeInsets.fromLTRB(20, 14, 20, 24),
        decoration: const BoxDecoration(
          color: AccountPalette.surface,
          borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        ),
        child: SafeArea(
          top: false,
          child: Form(
            key: _formKey,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Center(
                  child: Container(
                    width: 42,
                    height: 4,
                    decoration: BoxDecoration(
                      color: AccountPalette.border,
                      borderRadius: BorderRadius.circular(4),
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                const Text(
                  'تعديل الملف الشخصي',
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w900,
                    color: AccountPalette.deepNavy,
                  ),
                ),
                const SizedBox(height: 14),
                TextFormField(
                  controller: _nameCtrl,
                  decoration: _accountFieldDecoration(
                    label: 'الاسم الكامل',
                    icon: Icons.person_outline_rounded,
                  ),
                  validator: (val) {
                    if (val == null || val.trim().length < 2) {
                      return 'يرجى إدخال الاسم الكامل';
                    }
                    return null;
                  },
                ),
                const SizedBox(height: 12),
                TextFormField(
                  initialValue: TravoraUser.email,
                  readOnly: true,
                  textDirection: TextDirection.ltr,
                  decoration: _accountFieldDecoration(
                    label: 'البريد الإلكتروني (موثق بالحساب)',
                    icon: Icons.email_outlined,
                  ),
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: _phoneCtrl,
                  keyboardType: TextInputType.phone,
                  textDirection: TextDirection.ltr,
                  decoration: _accountFieldDecoration(
                    label: 'رقم الهاتف',
                    hint: '+2010...',
                    icon: Icons.phone_outlined,
                  ),
                ),
                const SizedBox(height: 18),
                SizedBox(
                  height: 50,
                  child: ElevatedButton(
                    onPressed: _saving ? null : _submit,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AccountPalette.primaryBlue,
                      foregroundColor: Colors.white,
                      elevation: 0,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                    ),
                    child: Text(
                      _saving ? 'جاري الحفظ...' : 'حفظ التغييرات',
                      style: const TextStyle(
                        fontWeight: FontWeight.w800,
                        fontSize: 15,
                      ),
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

/// نافذة تحديث أو إزالة الصورة الشخصية عبر PATCH /api/traveler/profile
class AvatarUpdateSheet extends StatefulWidget {
  final Future<void> Function({String? avatarUrl, bool clearAvatar}) onUpdate;

  const AvatarUpdateSheet({
    super.key,
    required this.onUpdate,
  });

  @override
  State<AvatarUpdateSheet> createState() => _AvatarUpdateSheetState();
}

class _AvatarUpdateSheetState extends State<AvatarUpdateSheet> {
  final _urlCtrl = TextEditingController(
    text: TravoraUser.avatarUrl.startsWith('http') ? TravoraUser.avatarUrl : '',
  );
  bool _saving = false;

  @override
  void dispose() {
    _urlCtrl.dispose();
    super.dispose();
  }

  Future<void> _save({bool clear = false}) async {
    if (_saving) return;
    final raw = _urlCtrl.text.trim();
    if (!clear && raw.isEmpty) return;

    setState(() => _saving = true);
    try {
      await widget.onUpdate(
        avatarUrl: clear ? null : raw,
        clearAvatar: clear,
      );
      if (mounted) Navigator.pop(context);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(
        bottom: MediaQuery.of(context).viewInsets.bottom,
      ),
      child: Container(
        padding: const EdgeInsets.fromLTRB(20, 14, 20, 24),
        decoration: const BoxDecoration(
          color: AccountPalette.surface,
          borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        ),
        child: SafeArea(
          top: false,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Center(
                child: Container(
                  width: 42,
                  height: 4,
                  decoration: BoxDecoration(
                    color: AccountPalette.border,
                    borderRadius: BorderRadius.circular(4),
                  ),
                ),
              ),
              const SizedBox(height: 14),
              const Text(
                'الصورة الشخصية',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w900,
                  color: AccountPalette.deepNavy,
                ),
              ),
              const SizedBox(height: 6),
              const Text(
                'أدخل رابط الصورة أو احذف الصورة الحالية لتحديث ملفك الشخصي.',
                style: TextStyle(
                  fontSize: 13,
                  color: AccountPalette.secondaryText,
                ),
              ),
              const SizedBox(height: 14),
              TextField(
                controller: _urlCtrl,
                textDirection: TextDirection.ltr,
                decoration: _accountFieldDecoration(
                  label: 'رابط الصورة (data:image/... أو https://)',
                  icon: Icons.image_outlined,
                ),
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  if (TravoraUser.avatarUrl.isNotEmpty) ...[
                    Expanded(
                      child: OutlinedButton(
                        onPressed: _saving ? null : () => _save(clear: true),
                        style: OutlinedButton.styleFrom(
                          foregroundColor: AccountPalette.danger,
                          side: const BorderSide(
                            color: AccountPalette.dangerBorder,
                          ),
                          padding: const EdgeInsets.symmetric(vertical: 13),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                        child: const Text(
                          'إزالة الصورة',
                          style: TextStyle(fontWeight: FontWeight.w800),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                  ],
                  Expanded(
                    child: ElevatedButton(
                      onPressed: _saving ? null : () => _save(),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AccountPalette.primaryBlue,
                        foregroundColor: Colors.white,
                        elevation: 0,
                        padding: const EdgeInsets.symmetric(vertical: 13),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                      child: Text(
                        _saving ? 'جاري التحديث...' : 'تحديث الصورة',
                        style: const TextStyle(fontWeight: FontWeight.w800),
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

/// نافذة تغيير كلمة المرور المرتبطة بـ POST /api/auth/change-password
class ChangePasswordSheet extends StatefulWidget {
  final BuildContext parentContext;

  const ChangePasswordSheet({
    super.key,
    required this.parentContext,
  });

  @override
  State<ChangePasswordSheet> createState() => _ChangePasswordSheetState();
}

class _ChangePasswordSheetState extends State<ChangePasswordSheet> {
  final _currentCtrl = TextEditingController();
  final _newCtrl = TextEditingController();
  final _confirmCtrl = TextEditingController();
  bool _revokeOthers = true;
  bool _saving = false;

  @override
  void dispose() {
    _currentCtrl.dispose();
    _newCtrl.dispose();
    _confirmCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_saving) return;
    if (_newCtrl.text.length < 8) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل'),
        ),
      );
      return;
    }
    if (_newCtrl.text != _confirmCtrl.text) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('كلمتا المرور غير متطابقتين')),
      );
      return;
    }

    setState(() => _saving = true);
    try {
      final msg = await TravoraAuthService.changePassword(
        currentPassword: _currentCtrl.text,
        newPassword: _newCtrl.text,
        revokeOtherSessions: _revokeOthers,
      );
      if (mounted) Navigator.pop(context);
      if (widget.parentContext.mounted) {
        ScaffoldMessenger.of(widget.parentContext)
            .showSnackBar(SnackBar(content: Text(msg)));
      }
    } catch (err) {
      if (!mounted) return;
      setState(() => _saving = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(err.toString()),
          backgroundColor: AccountPalette.danger,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(
        bottom: MediaQuery.of(context).viewInsets.bottom,
      ),
      child: Container(
        padding: const EdgeInsets.fromLTRB(20, 14, 20, 24),
        decoration: const BoxDecoration(
          color: AccountPalette.surface,
          borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        ),
        child: SafeArea(
          top: false,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Center(
                child: Container(
                  width: 42,
                  height: 4,
                  decoration: BoxDecoration(
                    color: AccountPalette.border,
                    borderRadius: BorderRadius.circular(4),
                  ),
                ),
              ),
              const SizedBox(height: 14),
              const Text(
                'تغيير كلمة المرور بأمان',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w900,
                  color: AccountPalette.deepNavy,
                ),
              ),
              const SizedBox(height: 14),
              TextField(
                controller: _currentCtrl,
                obscureText: true,
                decoration: _accountFieldDecoration(
                  label: 'كلمة المرور الحالية',
                  icon: Icons.lock_outline_rounded,
                ),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _newCtrl,
                obscureText: true,
                decoration: _accountFieldDecoration(
                  label: 'كلمة المرور الجديدة (8 أحرف فأكثر)',
                  icon: Icons.vpn_key_outlined,
                ),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _confirmCtrl,
                obscureText: true,
                decoration: _accountFieldDecoration(
                  label: 'تأكيد كلمة المرور الجديدة',
                  icon: Icons.check_circle_outline_rounded,
                ),
              ),
              CheckboxListTile(
                contentPadding: EdgeInsets.zero,
                value: _revokeOthers,
                activeColor: AccountPalette.primaryBlue,
                onChanged: (v) => setState(() => _revokeOthers = v ?? true),
                title: const Text(
                  'تسجيل الخروج من جميع الأجهزة الأخرى',
                  style: TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w600,
                    color: AccountPalette.deepNavy,
                  ),
                ),
              ),
              const SizedBox(height: 8),
              SizedBox(
                height: 50,
                child: ElevatedButton(
                  onPressed: _saving ? null : _submit,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AccountPalette.primaryBlue,
                    foregroundColor: Colors.white,
                    elevation: 0,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                    ),
                  ),
                  child: Text(
                    _saving ? 'جاري التحديث...' : 'حفظ كلمة المرور الجديدة',
                    style: const TextStyle(fontWeight: FontWeight.w800),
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

/// نافذة الأجهزة والجلسات النشطة المرتبطة بـ GET/DELETE /api/auth/sessions
class ActiveDevicesSheet extends StatefulWidget {
  final BuildContext parentContext;
  final Future<List<TravoraDeviceSession>> Function()? sessionsLoaderOverride;

  const ActiveDevicesSheet({
    super.key,
    required this.parentContext,
    this.sessionsLoaderOverride,
  });

  @override
  State<ActiveDevicesSheet> createState() => _ActiveDevicesSheetState();
}

class _ActiveDevicesSheetState extends State<ActiveDevicesSheet> {
  List<TravoraDeviceSession> _sessions = const [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final loader =
          widget.sessionsLoaderOverride ?? TravoraAuthService.listSessions;
      final list = await loader();
      if (!mounted) return;
      setState(() {
        _sessions = list;
        _loading = false;
      });
    } catch (err) {
      if (!mounted) return;
      setState(() {
        _error = err.toString().replaceFirst('Exception: ', '');
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final othersCount = _sessions.where((s) => !s.isCurrent).length;
    return Container(
      padding: const EdgeInsets.fromLTRB(20, 14, 20, 24),
      constraints: const BoxConstraints(maxHeight: 540),
      decoration: const BoxDecoration(
        color: AccountPalette.surface,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: SafeArea(
        top: false,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 42,
                height: 4,
                decoration: BoxDecoration(
                  color: AccountPalette.border,
                  borderRadius: BorderRadius.circular(4),
                ),
              ),
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                const Expanded(
                  child: Text(
                    'الأجهزة المسجلة بالحساب',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w900,
                      color: AccountPalette.deepNavy,
                    ),
                  ),
                ),
                if (othersCount > 0)
                  TextButton(
                    onPressed: () async {
                      final count =
                          await TravoraAuthService.revokeOtherSessions();
                      await _load();
                      if (!widget.parentContext.mounted) return;
                      ScaffoldMessenger.of(widget.parentContext).showSnackBar(
                        SnackBar(
                          content: Text('تم تسجيل الخروج من $count جهاز آخر'),
                        ),
                      );
                    },
                    child: const Text(
                      'إنهاء الباقي',
                      style: TextStyle(
                        color: AccountPalette.danger,
                        fontWeight: FontWeight.w800,
                        fontSize: 12.5,
                      ),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 12),
            if (_loading)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 28),
                child: Center(
                  child: CircularProgressIndicator(
                    color: AccountPalette.primaryBlue,
                  ),
                ),
              )
            else if (_error != null)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 20),
                child: Column(
                  children: [
                    Text(
                      _error!,
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        color: AccountPalette.secondaryText,
                      ),
                    ),
                    const SizedBox(height: 10),
                    TextButton(
                      onPressed: _load,
                      child: const Text('إعادة المحاولة'),
                    ),
                  ],
                ),
              )
            else if (_sessions.isEmpty)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 24),
                child: Center(
                  child: Text(
                    'لا توجد جلسات نشطة حالياً',
                    style: TextStyle(color: AccountPalette.secondaryText),
                  ),
                ),
              )
            else
              Flexible(
                child: ListView.separated(
                  shrinkWrap: true,
                  itemCount: _sessions.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 8),
                  itemBuilder: (_, i) {
                    final s = _sessions[i];
                    return Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: AccountPalette.background,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: AccountPalette.border),
                      ),
                      child: Row(
                        children: [
                          Container(
                            width: 40,
                            height: 40,
                            decoration: BoxDecoration(
                              color: AccountPalette.surface,
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: AccountPalette.border),
                            ),
                            alignment: Alignment.center,
                            child: Text(
                              s.icon,
                              style: const TextStyle(fontSize: 20),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  s.deviceName,
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w800,
                                    fontSize: 13.5,
                                    color: AccountPalette.deepNavy,
                                  ),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  s.isCurrent ? 'الجهاز الحالي' : 'جلسة نشطة',
                                  style: TextStyle(
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w700,
                                    color: s.isCurrent
                                        ? AccountPalette.successGreen
                                        : AccountPalette.secondaryText,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          if (!s.isCurrent)
                            TextButton(
                              onPressed: () async {
                                await TravoraAuthService.revokeSession(s.id);
                                await _load();
                              },
                              child: const Text(
                                'إنهاء',
                                style: TextStyle(
                                  color: AccountPalette.danger,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                            ),
                        ],
                      ),
                    );
                  },
                ),
              ),
          ],
        ),
      ),
    );
  }
}
