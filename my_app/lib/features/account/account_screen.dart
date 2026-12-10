import 'package:flutter/material.dart';

import 'package:my_app/core/core.dart';
import 'package:my_app/features/account/widgets/account_header.dart';
import 'package:my_app/features/account/widgets/account_menu_card.dart';
import 'package:my_app/features/account/widgets/account_palette.dart';
import 'package:my_app/features/account/widgets/account_sheets.dart';
import 'package:my_app/features/account/widgets/account_stats_section.dart';
import 'package:my_app/features/account/widgets/logout_widgets.dart';
import 'package:my_app/features/account/widgets/profile_hero_card.dart';
import 'package:my_app/features/auth/login_screen.dart';
import 'package:my_app/features/bookings/my_bookings_screen.dart';
import 'package:my_app/features/favorites/favorites_screen.dart';
import 'package:my_app/features/home/widgets/floating_support_button.dart';
import 'package:my_app/features/info/about_screen.dart';
import 'package:my_app/features/notifications/notifications_screen.dart';
import 'package:my_app/features/settings/settings_screen.dart';
import 'package:my_app/features/support/support_screen.dart';
import 'package:my_app/features/trips/my_trips_screen.dart';

/// شاشة حسابي الرئيسية في تطبيق Travora
class AccountScreen extends StatefulWidget {
  static const String routeName = '/account';

  /// دوال اختيارية لحقن السلوك في اختبارات Widget Tests فقط.
  final Future<void> Function()? statsSyncOverride;
  final Future<void> Function()? logoutOverride;
  final Future<List<TravoraDeviceSession>> Function()? sessionsLoaderOverride;

  const AccountScreen({
    super.key,
    this.statsSyncOverride,
    this.logoutOverride,
    this.sessionsLoaderOverride,
  });

  @override
  State<AccountScreen> createState() => _AccountScreenState();
}

class _AccountScreenState extends State<AccountScreen> {
  bool _isLoadingStats = true;
  bool _isUploadingAvatar = false;

  @override
  void initState() {
    super.initState();
    _refreshAccountData();
  }

  Future<void> _refreshAccountData({bool showSkeleton = true}) async {
    if (showSkeleton && mounted) {
      setState(() => _isLoadingStats = true);
    }
    try {
      final syncFn =
          widget.statsSyncOverride ?? TravoraAuthService.syncTravelerStats;
      await syncFn();
    } finally {
      if (mounted) {
        setState(() => _isLoadingStats = false);
      }
    }
  }

  void _openEditProfile() {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => Directionality(
        textDirection: TextDirection.rtl,
        child: EditProfileSheet(
          parentContext: context,
          onSaved: () {
            if (mounted) setState(() {});
          },
        ),
      ),
    );
  }

  void _openAvatarOptions() {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => Directionality(
        textDirection: TextDirection.rtl,
        child: AvatarUpdateSheet(
          onUpdate: ({String? avatarUrl, bool clearAvatar = false}) async {
            if (mounted) setState(() => _isUploadingAvatar = true);
            try {
              await TravoraAuthService.updateProfile(
                fullName: TravoraUser.name.isEmpty
                    ? 'مسافر Travora'
                    : TravoraUser.name,
                phone: TravoraUser.phone.isEmpty ? null : TravoraUser.phone,
                avatarUrl: avatarUrl,
                clearAvatar: clearAvatar,
              );
              if (!mounted) return;
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  content: Text(
                    clearAvatar
                        ? 'تمت إزالة الصورة الشخصية'
                        : 'تم تحديث الصورة الشخصية بنجاح',
                  ),
                ),
              );
            } catch (err) {
              if (!mounted) return;
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  content: Text(err.toString()),
                  backgroundColor: AccountPalette.danger,
                ),
              );
            } finally {
              if (mounted) setState(() => _isUploadingAvatar = false);
            }
          },
        ),
      ),
    );
  }

  void _openChangePassword() {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => Directionality(
        textDirection: TextDirection.rtl,
        child: ChangePasswordSheet(parentContext: context),
      ),
    );
  }

  void _openActiveDevices() {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => Directionality(
        textDirection: TextDirection.rtl,
        child: ActiveDevicesSheet(
          parentContext: context,
          sessionsLoaderOverride: widget.sessionsLoaderOverride,
        ),
      ),
    );
  }

  void _confirmLogout() {
    LogoutConfirmationDialog.show(
      context,
      onConfirmLogout: () async {
        final logoutFn = widget.logoutOverride ?? TravoraAuthService.logout;
        await logoutFn();
        if (!mounted) return;
        Navigator.of(context, rootNavigator: true).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const LoginScreen()),
          (route) => false,
        );
      },
    );
  }

  void _openPage(Widget page, {String? routeName}) {
    Navigator.push(
      context,
      MaterialPageRoute(
        settings: routeName != null ? RouteSettings(name: routeName) : null,
        builder: (_) => page,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder<int>(
      valueListenable: TravoraUser.version,
      builder: (_, __, ___) {
        final name =
            TravoraUser.name.isEmpty ? 'ضيفنا العزيز' : TravoraUser.name;
        final email = TravoraUser.email;
        final phone = TravoraUser.phone;
        final canPop = Navigator.canPop(context);

        return Directionality(
          textDirection: TextDirection.rtl,
          child: Scaffold(
            backgroundColor: AccountPalette.background,
            body: LayoutBuilder(
              builder: (context, constraints) {
                final isCompact = constraints.maxWidth < 380;
                final hPad = isCompact ? 14.0 : 18.0;

                return TravoraAtmosphericBackground(
                  child: Stack(
                    children: [
                      // 1. العناصر السحابية والطائرة ومسار الطيران (SVG)
                      const Positioned.fill(
                        child: IgnorePointer(
                          child: TravoraFloatingElements(),
                        ),
                      ),

                      // 2. زخرفة المعالم المصرية السفلية
                      const Positioned(
                        left: 0,
                        right: 0,
                        bottom: 0,
                        child: IgnorePointer(
                          child: Opacity(
                            opacity: 0.72,
                            child: TravoraFooterIllustration(height: 135),
                          ),
                        ),
                      ),

                      // 3. محتوى الشاشة الرئيسي القابل للسحب للتحديث
                      RefreshIndicator(
                        color: AccountPalette.primaryBlue,
                        backgroundColor: Colors.white,
                        onRefresh: () =>
                            _refreshAccountData(showSkeleton: false),
                        child: SingleChildScrollView(
                          physics: const AlwaysScrollableScrollPhysics(
                            parent: BouncingScrollPhysics(),
                          ),
                          padding: const EdgeInsets.only(bottom: 108),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              // الهيدر + منطقة الملف الشخصي فوق تدرج السماء الناعم
                              Container(
                                decoration: const BoxDecoration(
                                  gradient: AccountPalette.skyHeaderGradient,
                                ),
                                child: SafeArea(
                                  bottom: false,
                                  child: Column(
                                    children: [
                                      AccountHeader(
                                        canGoBack: canPop,
                                        isCompact: isCompact,
                                        onBack: () {
                                          if (Navigator.canPop(context)) {
                                            Navigator.pop(context);
                                          }
                                        },
                                      ),
                                      const SizedBox(height: 4),
                                      ProfileHeroCard(
                                        fullName: name,
                                        email: email,
                                        phone: phone,
                                        avatarUrl: TravoraUser.avatarUrl,
                                        hasPremiumMembership:
                                            TravoraUser.hasPremiumMembership,
                                        isUploadingAvatar: _isUploadingAvatar,
                                        isCompact: isCompact,
                                        onCameraTap: _openAvatarOptions,
                                        onEditProfile: _openEditProfile,
                                      ),
                                      const SizedBox(height: 18),
                                    ],
                                  ),
                                ),
                              ),

                              Padding(
                                padding: EdgeInsets.symmetric(horizontal: hPad),
                                child: Column(
                                  crossAxisAlignment:
                                      CrossAxisAlignment.stretch,
                                  children: [
                                    // 4. إحصائيات المستخدم الثلاثية (حجوزات / أماكن محفوظة / رحلات)
                                    ValueListenableBuilder<List<FavItem>>(
                                      valueListenable: TravoraFavorites.items,
                                      builder: (_, favs, __) {
                                        final savedCount =
                                            TravoraUser.savedPlaces > 0
                                                ? TravoraUser.savedPlaces
                                                : favs.length;
                                        return AccountStatsSection(
                                          bookingsCount: TravoraUser.bookings,
                                          savedPlacesCount: savedCount,
                                          tripsCount: TravoraUser.trips,
                                          isLoading: _isLoadingStats,
                                          onBookingsTap: () => _openPage(
                                            const MyBookingsScreen(),
                                          ),
                                          onSavedTap: () => _openPage(
                                            const FavoritesScreen(),
                                          ),
                                          onTripsTap: () => _openPage(
                                            const MyTripsScreen(),
                                          ),
                                        );
                                      },
                                    ),

                                    // 5. قسم رحلاتي وحجوزاتي
                                    const AccountSectionHeader(
                                      title: 'رحلاتي وحجوزاتي',
                                    ),
                                    AccountMenuCard(
                                      key: const ValueKey('menu_my_trips'),
                                      icon: Icons.flight_rounded,
                                      title: 'رحلاتي',
                                      subtitle: 'خططك ورحلاتك القادمة',
                                      onTap: () => _openPage(
                                        const MyTripsScreen(),
                                      ),
                                    ),
                                    AccountMenuCard(
                                      key: const ValueKey('menu_my_bookings'),
                                      icon: Icons.event_available_rounded,
                                      title: 'حجوزاتي',
                                      subtitle: 'القادمة والملغاة',
                                      onTap: () => _openPage(
                                        const MyBookingsScreen(),
                                      ),
                                    ),
                                    AccountMenuCard(
                                      key: const ValueKey('menu_favorites'),
                                      icon: Icons.favorite_border_rounded,
                                      title: 'المفضلة',
                                      subtitle: 'الأماكن والخدمات المحفوظة',
                                      onTap: () => _openPage(
                                        const FavoritesScreen(),
                                      ),
                                    ),
                                    ValueListenableBuilder<
                                        List<TravoraNotification>>(
                                      valueListenable:
                                          TravoraNotifications.items,
                                      builder: (_, notifs, __) {
                                        final unread = notifs
                                            .where((n) => !n.isRead)
                                            .length;
                                        return AccountMenuCard(
                                          key: const ValueKey(
                                            'menu_notifications',
                                          ),
                                          icon:
                                              Icons.notifications_none_rounded,
                                          title: 'الإشعارات',
                                          subtitle: 'التنبيهات والتحديثات',
                                          badgeCount: unread,
                                          onTap: () => _openPage(
                                            const NotificationsScreen(),
                                            routeName:
                                                NotificationsScreen.routeName,
                                          ),
                                        );
                                      },
                                    ),

                                    // 6. قسم الأمان وإدارة الجلسات
                                    const AccountSectionHeader(
                                      title: 'الأمان وإدارة الجلسات',
                                    ),
                                    AccountMenuCard(
                                      key: const ValueKey(
                                        'menu_change_password',
                                      ),
                                      icon: Icons.lock_outline_rounded,
                                      title: 'تغيير كلمة المرور',
                                      subtitle: 'تحديث كلمة المرور بأمان',
                                      onTap: _openChangePassword,
                                    ),
                                    AccountMenuCard(
                                      key: const ValueKey('menu_devices'),
                                      icon: Icons.devices_rounded,
                                      title: 'الأجهزة المسجلة بالحساب',
                                      subtitle: 'عرض وإنهاء الجلسات النشطة',
                                      onTap: _openActiveDevices,
                                    ),
                                    AccountMenuCard(
                                      key: const ValueKey('menu_settings'),
                                      icon: Icons.settings_outlined,
                                      title: 'الإعدادات',
                                      subtitle: 'اللغة وتفضيلات التطبيق',
                                      onTap: () => _openPage(
                                        const SettingsScreen(),
                                      ),
                                    ),

                                    // 7. قسم الدعم والمساعدة
                                    const AccountSectionHeader(
                                      title: 'الدعم والمساعدة',
                                    ),
                                    AccountMenuCard(
                                      key: const ValueKey('menu_support'),
                                      icon: Icons.headset_mic_outlined,
                                      title: 'الدعم والمساعدة',
                                      subtitle: 'تواصل معنا',
                                      onTap: () => _openPage(
                                        const SupportScreen(),
                                      ),
                                    ),
                                    AccountMenuCard(
                                      key: const ValueKey('menu_about'),
                                      icon: Icons.info_outline_rounded,
                                      title: 'عن Travora',
                                      subtitle: 'منصة لحجز رحلة كاملة',
                                      onTap: () => _openPage(
                                        const AboutScreen(),
                                      ),
                                    ),

                                    const SizedBox(height: 12),

                                    // 8. زر تسجيل الخروج
                                    LogoutButton(onPressed: _confirmLogout),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),

                      // 9. زر الدعم الفني العائم
                      Positioned(
                        left: 16,
                        bottom: 18,
                        child: FloatingSupportButton(
                          onTap: () => _openPage(const SupportScreen()),
                        ),
                      ),
                    ],
                  ),
                );
              },
            ),
          ),
        );
      },
    );
  }
}
