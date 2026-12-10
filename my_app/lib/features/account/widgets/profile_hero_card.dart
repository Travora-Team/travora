import 'dart:convert';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:my_app/features/account/widgets/account_palette.dart';

/// صورة المستخدم الدائرية مع زر الكاميرا ومؤشر التحميل أثناء الرفع
class ProfileAvatar extends StatelessWidget {
  final String avatarUrl;
  final bool isUploading;
  final VoidCallback onCameraTap;
  final double size;

  const ProfileAvatar({
    super.key,
    required this.avatarUrl,
    required this.isUploading,
    required this.onCameraTap,
    this.size = 96,
  });

  Uint8List? _decodeDataUri(String uri) {
    if (!uri.startsWith('data:image/')) return null;
    final comma = uri.indexOf(',');
    if (comma < 0) return null;
    try {
      return base64Decode(uri.substring(comma + 1));
    } catch (_) {
      return null;
    }
  }

  Widget _buildFallbackIcon() {
    return Icon(
      Icons.person_rounded,
      size: size * 0.56,
      color: AccountPalette.primaryBlue,
    );
  }

  Widget _buildImage() {
    final trimmed = avatarUrl.trim();
    if (trimmed.isEmpty) return _buildFallbackIcon();

    final bytes = _decodeDataUri(trimmed);
    if (bytes != null) {
      return Image.memory(
        bytes,
        width: size,
        height: size,
        fit: BoxFit.cover,
        errorBuilder: (_, __, ___) => _buildFallbackIcon(),
      );
    }

    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return Image.network(
        trimmed,
        width: size,
        height: size,
        fit: BoxFit.cover,
        errorBuilder: (_, __, ___) => _buildFallbackIcon(),
      );
    }

    return _buildFallbackIcon();
  }

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      key: const ValueKey('account_avatar_button'),
      onTap: isUploading ? null : onCameraTap,
      child: SizedBox(
        width: size + 8,
        height: size + 6,
        child: Stack(
          clipBehavior: Clip.none,
          alignment: Alignment.center,
          children: [
            Container(
              width: size,
              height: size,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: AccountPalette.lightBlue,
                border: Border.all(
                  color: Colors.white,
                  width: 3.5,
                ),
                boxShadow: const [
                  BoxShadow(
                    color: Color(0x18082F70),
                    blurRadius: 18,
                    offset: Offset(0, 8),
                  ),
                ],
              ),
              child: ClipOval(
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    Center(child: _buildImage()),
                    if (isUploading)
                      Container(
                        color: AccountPalette.deepNavy.withValues(alpha: 0.35),
                        alignment: Alignment.center,
                        child: const SizedBox(
                          width: 24,
                          height: 24,
                          child: CircularProgressIndicator(
                            strokeWidth: 2.6,
                            color: Colors.white,
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ),
            Positioned(
              bottom: 2,
              left: 2,
              child: Container(
                width: 30,
                height: 30,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: AccountPalette.primaryGradient,
                  border: Border.all(color: Colors.white, width: 2),
                  boxShadow: [
                    BoxShadow(
                      color: AccountPalette.primaryBlue.withValues(alpha: 0.3),
                      blurRadius: 8,
                      offset: const Offset(0, 3),
                    ),
                  ],
                ),
                child: const Icon(
                  Icons.camera_alt_rounded,
                  size: 15,
                  color: Colors.white,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// شارة عضوية Travora المميزة — تُعرض فقط عند توفرها فعلياً في بيانات المستخدم
class ProfileMembershipBadge extends StatelessWidget {
  final String label;

  const ProfileMembershipBadge({
    super.key,
    this.label = 'عضوية Travora المميزة',
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      key: const ValueKey('account_membership_badge'),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 7),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.9),
        borderRadius: BorderRadius.circular(24),
        border: Border.all(
          color: AccountPalette.primaryBlue.withValues(alpha: 0.55),
          width: 1.2,
        ),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0F0878E8),
            blurRadius: 10,
            offset: Offset(0, 4),
          ),
        ],
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(
            Icons.workspace_premium_rounded,
            size: 17,
            color: AccountPalette.primaryBlue,
          ),
          const SizedBox(width: 6),
          Text(
            label,
            style: const TextStyle(
              fontSize: 12.5,
              fontWeight: FontWeight.w800,
              color: AccountPalette.primaryBlue,
            ),
          ),
        ],
      ),
    );
  }
}

/// زر تعديل الملف الشخصي
class EditProfileButton extends StatelessWidget {
  final VoidCallback onPressed;

  const EditProfileButton({
    super.key,
    required this.onPressed,
  });

  @override
  Widget build(BuildContext context) {
    return OutlinedButton.icon(
      key: const ValueKey('edit_profile_button'),
      onPressed: onPressed,
      style: OutlinedButton.styleFrom(
        backgroundColor: Colors.white.withValues(alpha: 0.92),
        foregroundColor: AccountPalette.primaryBlue,
        side: const BorderSide(
          color: AccountPalette.border,
          width: 1.2,
        ),
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(22),
        ),
      ),
      icon: const Icon(Icons.edit_outlined, size: 17),
      label: const Text(
        'تعديل الملف الشخصي',
        style: TextStyle(
          fontSize: 13,
          fontWeight: FontWeight.w800,
        ),
      ),
    );
  }
}

/// بطاقة/منطقة الهيرو العليا للملف الشخصي
class ProfileHeroCard extends StatelessWidget {
  final String fullName;
  final String email;
  final String phone;
  final String avatarUrl;
  final bool hasPremiumMembership;
  final bool isUploadingAvatar;
  final bool isCompact;
  final VoidCallback onCameraTap;
  final VoidCallback onEditProfile;

  const ProfileHeroCard({
    super.key,
    required this.fullName,
    required this.email,
    required this.phone,
    required this.avatarUrl,
    required this.hasPremiumMembership,
    required this.isUploadingAvatar,
    required this.isCompact,
    required this.onCameraTap,
    required this.onEditProfile,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.symmetric(horizontal: isCompact ? 16 : 20),
      child: Column(
        children: [
          ProfileAvatar(
            avatarUrl: avatarUrl,
            isUploading: isUploadingAvatar,
            onCameraTap: onCameraTap,
            size: isCompact ? 88 : 96,
          ),
          const SizedBox(height: 10),
          const Text(
            'مرحباً بك في حسابك',
            style: TextStyle(
              fontSize: 12.5,
              fontWeight: FontWeight.w700,
              color: AccountPalette.primaryBlue,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            fullName,
            textAlign: TextAlign.center,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: isCompact ? 21 : 24,
              fontWeight: FontWeight.w900,
              color: AccountPalette.deepNavy,
              height: 1.2,
            ),
          ),
          if (email.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text(
              email,
              textDirection: TextDirection.ltr,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                fontSize: 13.5,
                fontWeight: FontWeight.w600,
                color: AccountPalette.subtitleText,
              ),
            ),
          ],
          if (phone.isNotEmpty) ...[
            const SizedBox(height: 2),
            Text(
              phone,
              textDirection: TextDirection.ltr,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: AccountPalette.secondaryText,
              ),
            ),
          ],
          const SizedBox(height: 12),
          Wrap(
            alignment: WrapAlignment.center,
            spacing: 8,
            runSpacing: 8,
            children: [
              if (hasPremiumMembership) const ProfileMembershipBadge(),
              EditProfileButton(onPressed: onEditProfile),
            ],
          ),
        ],
      ),
    );
  }
}
