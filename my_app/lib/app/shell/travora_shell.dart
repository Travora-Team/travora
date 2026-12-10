import 'package:flutter/material.dart';

import 'package:my_app/core/core.dart';
import 'package:my_app/app/navigation/travora_top_bar.dart';
import 'package:my_app/app/navigation/travel_bottom_nav.dart';

import 'package:my_app/features/account/account_screen.dart';
import 'package:my_app/features/auth/login_screen.dart';
import 'package:my_app/features/home/home_screen.dart';
import 'package:my_app/features/notifications/notifications_screen.dart';
import 'package:my_app/features/reels/reels_screen.dart';
import 'package:my_app/features/search/search_screen.dart';
import 'package:my_app/features/trips/my_trips_screen.dart';
import 'package:my_app/features/trips/trip_services_screen.dart';

class TravoraShell extends StatefulWidget {
  final int initialTab;

  const TravoraShell({super.key, this.initialTab = 4});

  @override
  State<TravoraShell> createState() => _TravoraShellState();
}

class _TravoraShellState extends State<TravoraShell> {
  static const Duration _tabAnimationDuration = Duration(milliseconds: 480);

  final GlobalKey<NavigatorState> _navigatorKey = GlobalKey<NavigatorState>();

  late final _ShellNavigatorObserver _navigatorObserver;

  late int _selectedIndex;

  bool _canGoBack = false;
  bool _isCustomHeaderRoute = false;
  bool _isChangingTab = false;

  @override
  void initState() {
    super.initState();
    _selectedIndex = widget.initialTab;

    _navigatorObserver = _ShellNavigatorObserver(
      _refreshBackState,
    );
  }

  // تحديث حالة زر الرجوع وهوية الرأس عند فتح أو إغلاق صفحة.
  void _refreshBackState(String? topRouteName) {
    if (!mounted) return;

    final canPop = _navigatorKey.currentState?.canPop() ?? false;
    final isCustomHeader = topRouteName == NotificationsScreen.routeName ||
        topRouteName == AccountScreen.routeName ||
        topRouteName == TravoraSearchScreen.routeName;

    if (canPop != _canGoBack || isCustomHeader != _isCustomHeaderRoute) {
      setState(() {
        _canGoBack = canPop;
        _isCustomHeaderRoute = isCustomHeader;
      });
    }
  }

  // إنشاء انتقال موحد لجميع الصفحات.
  Route<void> _createRoute(Widget page, {String? routeName}) {
    return PageRouteBuilder<void>(
      settings: routeName != null ? RouteSettings(name: routeName) : null,
      pageBuilder: (_, animation, secondaryAnimation) => page,
      transitionDuration: const Duration(milliseconds: 220),
      reverseTransitionDuration: const Duration(milliseconds: 180),
      transitionsBuilder: (
        context,
        animation,
        secondaryAnimation,
        child,
      ) {
        final curvedAnimation = CurvedAnimation(
          parent: animation,
          curve: Curves.easeOutCubic,
        );

        return FadeTransition(
          opacity: curvedAnimation,
          child: SlideTransition(
            position: Tween<Offset>(
              begin: const Offset(0, 0.025),
              end: Offset.zero,
            ).animate(curvedAnimation),
            child: child,
          ),
        );
      },
    );
  }

  // الصفحة التي يفتحها كل تبويب.
  Widget _pageForTab(int index) {
    switch (index) {
      case 0:
        return TravoraUser.isLoggedIn
            ? const AccountScreen()
            : const LoginScreen();

      case 1:
        return const MyTripsScreen();

      case 2:
        return const ReelsScreen();

      case 3:
        return const TripServicesScreen();

      case 4:
      default:
        return const HomeScreen();
    }
  }

  // فتح شاشة فرعية داخل Navigator الداخلي.
  void _pushPage(Widget page, {String? routeName}) {
    final navigator = _navigatorKey.currentState;

    if (navigator == null) return;

    navigator.push<void>(_createRoute(page, routeName: routeName));
  }

  // الانتقال إلى صفحة تبويب جديدة.
  void _selectTab(int index) {
    if (index < 0 || index > 4 || _isChangingTab) return;

    // إذا لم يكن المستخدم مسجلاً، نفتح شاشة تسجيل الدخول بكامل الشاشة
    // لإخفاء الشريط العلوي وشريط التنقل السفلي.
    if (index == 0 && !TravoraUser.isLoggedIn) {
      Navigator.of(context, rootNavigator: true).push(
        _createRoute(const LoginScreen()),
      );
      return;
    }

    final navigator = _navigatorKey.currentState;

    // الضغط مجددًا على التبويب الحالي يعيد إلى الصفحة
    // الرئيسية الخاصة به دون إعادة بناء التطبيق.
    if (index == _selectedIndex) {
      if (navigator != null && navigator.canPop()) {
        navigator.popUntil((route) => route.isFirst);
      }
      return;
    }

    setState(() {
      _selectedIndex = index;
      _isChangingTab = true;
    });

    // ننتظر انتهاء حركة CurvedNavigationBar.
    Future.delayed(_tabAnimationDuration, () {
      if (!mounted) return;

      final currentNavigator = _navigatorKey.currentState;

      if (currentNavigator != null) {
        currentNavigator.pushAndRemoveUntil<void>(
          _createRoute(_pageForTab(index)),
          (route) => false,
        );
      }

      if (mounted) {
        setState(() {
          _isChangingTab = false;
        });
      }
    });
  }

  // زر الرجوع الموجود في الشريط العلوي.
  void _handleBack() {
    final navigator = _navigatorKey.currentState;

    if (navigator != null && navigator.canPop()) {
      navigator.pop();
    }
  }

  // العودة إلى الصفحة الرئيسية.
  void _goHome() {
    _selectTab(4);
  }

  @override
  Widget build(BuildContext context) {
    // الرئيسية والريلز وحسابي والإشعارات والبحث تعرض هيدراً مدمجاً بدون تكرار
    final bool isRootHome = _selectedIndex == 4 && !_canGoBack;
    final bool isRootReels = _selectedIndex == 2 && !_canGoBack;
    final bool isRootAccount =
        _selectedIndex == 0 && !_canGoBack && TravoraUser.isLoggedIn;
    final bool showGlobalTopBar =
        !isRootHome && !isRootReels && !isRootAccount && !_isCustomHeaderRoute;

    return Scaffold(
      backgroundColor: backgroundColor,

      // الشريط العلوي يظهر في الصفحات الفرعية ويُخفى على الرئيسية المدمجة.
      appBar: showGlobalTopBar
          ? TravoraTopBar(
              canGoBack: _canGoBack,
              onBack: _handleBack,
              onHome: _goHome,
              onSearch: () {
                _pushPage(
                  const TravoraSearchScreen(),
                  routeName: TravoraSearchScreen.routeName,
                );
              },
              onNotifications: () {
                _pushPage(
                  const NotificationsScreen(),
                  routeName: NotificationsScreen.routeName,
                );
              },
              onAccount: () {
                if (!TravoraUser.isLoggedIn) {
                  Navigator.of(context, rootNavigator: true).push(
                    _createRoute(const LoginScreen()),
                  );
                  return;
                }
                _pushPage(
                  const AccountScreen(),
                  routeName: AccountScreen.routeName,
                );
              },
            )
          : null,

      // الشاشات تتغير هنا فقط.
      body: NavigatorPopHandler<dynamic>(
        onPopWithResult: (_) {
          _navigatorKey.currentState?.maybePop();
        },
        child: Navigator(
          key: _navigatorKey,
          observers: [_navigatorObserver],
          onGenerateRoute: (_) {
            return _createRoute(_pageForTab(_selectedIndex));
          },
        ),
      ),

      // الشريط السفلي ثابت أيضًا.
      bottomNavigationBar: TravelBottomNav(
        selectedIndex: _selectedIndex,
        isNavigationLocked: _isChangingTab,
        onTap: _selectTab,
      ),
    );
  }
}

// مراقبة الصفحات داخل Navigator الداخلي.
// لا نعيد إنشاء TravoraShell عند التنقل.
class _ShellNavigatorObserver extends NavigatorObserver {
  _ShellNavigatorObserver(this.onChanged);

  final ValueChanged<String?> onChanged;

  void _notify(Route<dynamic>? activeRoute) {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      onChanged(activeRoute?.settings.name);
    });
  }

  @override
  void didPush(
    Route<dynamic> route,
    Route<dynamic>? previousRoute,
  ) {
    super.didPush(route, previousRoute);
    _notify(route);
  }

  @override
  void didPop(
    Route<dynamic> route,
    Route<dynamic>? previousRoute,
  ) {
    super.didPop(route, previousRoute);
    _notify(previousRoute);
  }

  @override
  void didRemove(
    Route<dynamic> route,
    Route<dynamic>? previousRoute,
  ) {
    super.didRemove(route, previousRoute);
    _notify(previousRoute);
  }

  @override
  void didReplace({
    Route<dynamic>? newRoute,
    Route<dynamic>? oldRoute,
  }) {
    super.didReplace(newRoute: newRoute, oldRoute: oldRoute);
    _notify(newRoute);
  }
}
