import 'package:flutter/material.dart';
import 'package:my_app/features/account/widgets/account_palette.dart';

/// زر تسجيل الخروج بحدود حمراء ناعمة مطابق للتصميم المرجعي
class LogoutButton extends StatelessWidget {
  final VoidCallback onPressed;

  const LogoutButton({
    super.key,
    required this.onPressed,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AccountPalette.dangerSurface,
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        key: const ValueKey('account_logout_button'),
        onTap: onPressed,
        borderRadius: BorderRadius.circular(18),
        child: Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(vertical: 15, horizontal: 16),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            border: Border.all(
              color: AccountPalette.dangerBorder,
              width: 1.2,
            ),
          ),
          child: const Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                Icons.logout_rounded,
                size: 20,
                color: AccountPalette.danger,
              ),
              SizedBox(width: 8),
              Text(
                'تسجيل الخروج',
                style: TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w800,
                  color: AccountPalette.danger,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// نافذة تأكيد تسجيل الخروج مع حالة التحميل ومنع الإغلاق العشوائي أثناء المسح
class LogoutConfirmationDialog extends StatefulWidget {
  final Future<void> Function() onConfirmLogout;

  const LogoutConfirmationDialog({
    super.key,
    required this.onConfirmLogout,
  });

  static Future<void> show(
    BuildContext context, {
    required Future<void> Function() onConfirmLogout,
  }) {
    return showDialog<void>(
      context: context,
      barrierDismissible: true,
      builder: (_) => LogoutConfirmationDialog(
        onConfirmLogout: onConfirmLogout,
      ),
    );
  }

  @override
  State<LogoutConfirmationDialog> createState() =>
      _LogoutConfirmationDialogState();
}

class _LogoutConfirmationDialogState extends State<LogoutConfirmationDialog> {
  bool _submitting = false;

  Future<void> _handleConfirm() async {
    if (_submitting) return;
    setState(() => _submitting = true);
    try {
      await widget.onConfirmLogout();
    } finally {
      if (mounted) {
        setState(() => _submitting = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.rtl,
      child: AlertDialog(
        backgroundColor: AccountPalette.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(24),
        ),
        title: Row(
          children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                color: AccountPalette.dangerSurface,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AccountPalette.dangerBorder),
              ),
              child: const Icon(
                Icons.logout_rounded,
                color: AccountPalette.danger,
                size: 20,
              ),
            ),
            const SizedBox(width: 10),
            const Expanded(
              child: Text(
                'تسجيل الخروج',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w900,
                  color: AccountPalette.deepNavy,
                ),
              ),
            ),
          ],
        ),
        content: const Text(
          'هل أنت متأكد أنك تريد تسجيل الخروج من حسابك؟',
          style: TextStyle(
            fontSize: 14,
            height: 1.55,
            color: AccountPalette.subtitleText,
          ),
        ),
        actionsPadding: const EdgeInsets.fromLTRB(16, 4, 16, 16),
        actions: [
          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  key: const ValueKey('logout_cancel_button'),
                  onPressed: _submitting ? null : () => Navigator.pop(context),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: AccountPalette.deepNavy,
                    side: const BorderSide(color: AccountPalette.border),
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                  child: const Text(
                    'إلغاء',
                    style: TextStyle(fontWeight: FontWeight.w800),
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: ElevatedButton(
                  key: const ValueKey('logout_confirm_button'),
                  onPressed: _submitting ? null : _handleConfirm,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AccountPalette.danger,
                    foregroundColor: Colors.white,
                    elevation: 0,
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                  child: _submitting
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(
                            strokeWidth: 2.2,
                            color: Colors.white,
                          ),
                        )
                      : const Text(
                          'تسجيل الخروج',
                          style: TextStyle(fontWeight: FontWeight.w800),
                        ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
