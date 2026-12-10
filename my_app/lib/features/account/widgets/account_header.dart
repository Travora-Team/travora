import 'package:flutter/material.dart';
import 'package:my_app/core/core.dart';
import 'package:my_app/features/account/widgets/account_palette.dart';

/// رأس شاشة حسابي الموحد القابل لإعادة الاستخدام في شاشات المسافر:
/// شعار Travora الأصلي + زر رجوع زجاجي عند الحاجة
class AccountHeader extends StatelessWidget {
  final bool canGoBack;
  final bool isCompact;
  final VoidCallback onBack;

  const AccountHeader({
    super.key,
    required this.canGoBack,
    required this.isCompact,
    required this.onBack,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.fromLTRB(
        isCompact ? 14 : 18,
        10,
        isCompact ? 14 : 18,
        6,
      ),
      child: Row(
        children: [
          const Flexible(
            child: FittedBox(
              fit: BoxFit.scaleDown,
              alignment: AlignmentDirectional.centerStart,
              child: Padding(
                padding: EdgeInsets.symmetric(vertical: 4),
                child: TravoraBrandLogo(compact: true),
              ),
            ),
          ),
          const Spacer(),
          if (canGoBack)
            Tooltip(
              message: 'رجوع',
              child: Material(
                color: Colors.white.withValues(alpha: 0.86),
                shape: const CircleBorder(),
                child: InkWell(
                  key: const ValueKey('account_back_button'),
                  onTap: onBack,
                  customBorder: const CircleBorder(),
                  child: Container(
                    width: 42,
                    height: 42,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(
                        color: Colors.white.withValues(alpha: 0.92),
                        width: 1.2,
                      ),
                      boxShadow: const [
                        BoxShadow(
                          color: Color(0x14082F70),
                          blurRadius: 12,
                          offset: Offset(0, 4),
                        ),
                      ],
                    ),
                    child: const Icon(
                      Icons.arrow_forward_ios_rounded,
                      size: 18,
                      color: AccountPalette.primaryBlue,
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
