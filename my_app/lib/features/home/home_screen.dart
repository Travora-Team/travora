import 'package:flutter/material.dart';

import 'package:my_app/core/core.dart';
import 'package:my_app/features/account/account_screen.dart';
import 'package:my_app/features/auth/login_screen.dart';
import 'package:my_app/features/destinations/destinations_screen.dart';
import 'package:my_app/features/experiences/explore_activities_screen.dart';
import 'package:my_app/features/home/services/home_data_service.dart';
import 'package:my_app/features/home/widgets/destination_search_bar.dart';
import 'package:my_app/features/home/widgets/floating_support_button.dart';
import 'package:my_app/features/home/widgets/home_header.dart';
import 'package:my_app/features/home/widgets/home_hero_section.dart';
import 'package:my_app/features/home/widgets/quick_access_section.dart';
import 'package:my_app/features/home/widgets/special_offers_banner.dart';
import 'package:my_app/features/home/widgets/upcoming_trips_section.dart';
import 'package:my_app/features/hotels/hotels_screen.dart';
import 'package:my_app/features/notifications/notifications_screen.dart';
import 'package:my_app/features/search/search_screen.dart';
import 'package:my_app/features/support/support_screen.dart';
import 'package:my_app/features/transport/transport_screen.dart';
import 'package:my_app/features/trips/my_trips_screen.dart';

class HomeScreen extends StatefulWidget {
  final Future<HomeOverviewResult> Function()? overviewLoaderOverride;

  const HomeScreen({super.key, this.overviewLoaderOverride});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  bool _loading = true;
  String? _error;
  List<HomeTripCardModel> _trips = const [];
  String _selectedCityFilter = 'القاهرة';
  String _selectedServiceFilter = 'الفنادق والمنتجعات';

  @override
  void initState() {
    super.initState();
    _loadOverview();
  }

  Future<void> _loadOverview() async {
    if (mounted) {
      setState(() {
        _loading = true;
        _error = null;
      });
    }
    try {
      final result = widget.overviewLoaderOverride != null
          ? await widget.overviewLoaderOverride!()
          : await HomeDataService.fetchOverview();
      if (!mounted) return;
      setState(() {
        _trips = result.trips;
        _loading = false;
      });
    } catch (err) {
      if (!mounted) return;
      setState(() {
        _error = err.toString();
        _loading = false;
      });
    }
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

  void _openProfile() {
    if (!TravoraUser.isLoggedIn) {
      Navigator.of(context, rootNavigator: true).push(
        MaterialPageRoute(builder: (_) => const LoginScreen()),
      );
      return;
    }
    _openPage(const AccountScreen(), routeName: AccountScreen.routeName);
  }

  void _openFilterSheet() {
    const cities = ['القاهرة', 'الأقصر', 'أسوان', 'شرم الشيخ', 'الغردقة'];
    const services = [
      'الفنادق والمنتجعات',
      'الجولات والرحلات',
      'النقل السياحي',
      'الوجهات السياحية',
    ];

    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.transparent,
      isScrollControlled: true,
      builder: (sheetCtx) => StatefulBuilder(
        builder: (sheetCtx, setSheetState) => Directionality(
          textDirection: TextDirection.rtl,
          child: Container(
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
            decoration: const BoxDecoration(
              color: Colors.white,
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
                        color: TravoraHomeColors.border,
                        borderRadius: BorderRadius.circular(4),
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),
                  const Text(
                    'تصفية البحث السريع',
                    style: TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w900,
                      color: TravoraHomeColors.deepNavy,
                    ),
                  ),
                  const SizedBox(height: 14),
                  const Text(
                    'الوجهة المفضلة',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                      color: TravoraHomeColors.text,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: cities.map((city) {
                      final active = _selectedCityFilter == city;
                      return ChoiceChip(
                        label: Text(city),
                        selected: active,
                        selectedColor: TravoraHomeColors.primaryBlue,
                        labelStyle: TextStyle(
                          fontWeight: FontWeight.w700,
                          fontSize: 12.5,
                          color: active
                              ? Colors.white
                              : TravoraHomeColors.deepNavy,
                        ),
                        backgroundColor: const Color(0xFFEEF5FF),
                        side: BorderSide.none,
                        onSelected: (_) {
                          setSheetState(() => _selectedCityFilter = city);
                          setState(() => _selectedCityFilter = city);
                        },
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 16),
                  const Text(
                    'نوع الخدمة',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                      color: TravoraHomeColors.text,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: services.map((service) {
                      final active = _selectedServiceFilter == service;
                      return ChoiceChip(
                        label: Text(service),
                        selected: active,
                        selectedColor: TravoraHomeColors.primaryBlue,
                        labelStyle: TextStyle(
                          fontWeight: FontWeight.w700,
                          fontSize: 12.5,
                          color: active
                              ? Colors.white
                              : TravoraHomeColors.deepNavy,
                        ),
                        backgroundColor: const Color(0xFFEEF5FF),
                        side: BorderSide.none,
                        onSelected: (_) {
                          setSheetState(() => _selectedServiceFilter = service);
                          setState(() => _selectedServiceFilter = service);
                        },
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 20),
                  SizedBox(
                    width: double.infinity,
                    height: 50,
                    child: ElevatedButton(
                      onPressed: () {
                        Navigator.pop(sheetCtx);
                        if (_selectedServiceFilter == 'الفنادق والمنتجعات') {
                          _openPage(const HotelsScreen());
                        } else if (_selectedServiceFilter == 'النقل السياحي') {
                          _openPage(const TransportScreen());
                        } else if (_selectedServiceFilter ==
                            'الجولات والرحلات') {
                          _openPage(const ExploreActivitiesScreen());
                        } else {
                          _openPage(const DestinationsScreen());
                        }
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: TravoraHomeColors.primaryBlue,
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(24),
                        ),
                      ),
                      child: const Text(
                        'عرض النتائج',
                        style: TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        backgroundColor: TravoraHomeColors.background,
        body: TravoraAtmosphericBackground(
          child: LayoutBuilder(
            builder: (context, constraints) {
              final bool isCompact = constraints.maxHeight < 700;
              final double hPad = constraints.maxWidth < 360 ? 14 : 18;

              return Stack(
                children: [
                  // الطبقات الجوية الزخرفية خلف المحتوى (لا تعيق التفاعل)
                  const Positioned.fill(
                    child: TravoraFloatingElements(),
                  ),
                  const Positioned(
                    left: 0,
                    right: 0,
                    bottom: 0,
                    child: TravoraFooterIllustration(height: 118),
                  ),

                  // المحتوى التمريري الرئيسي
                  Positioned.fill(
                    child: RefreshIndicator(
                      color: TravoraHomeColors.primaryBlue,
                      onRefresh: _loadOverview,
                      child: SingleChildScrollView(
                        physics: const AlwaysScrollableScrollPhysics(
                          parent: BouncingScrollPhysics(),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            // 1. البانر السياحي + الهيدر المدمج (بالشعار الجديد فقط)
                            ValueListenableBuilder<List<TravoraNotification>>(
                              valueListenable: TravoraNotifications.items,
                              builder: (_, notifs, __) => HomeHeroSection(
                                unreadNotifications:
                                    notifs.where((n) => !n.isRead).length,
                                isCompact: isCompact,
                                onSearchTap: () => _openPage(
                                  const TravoraSearchScreen(),
                                  routeName: TravoraSearchScreen.routeName,
                                ),
                                onNotificationsTap: () => _openPage(
                                  const NotificationsScreen(),
                                  routeName: NotificationsScreen.routeName,
                                ),
                                onProfileTap: _openProfile,
                              ),
                            ),

                            // 2. شريط البحث البارز المتداخل مع أسفل الهيرو
                            Transform.translate(
                              offset: const Offset(0, -24),
                              child: Padding(
                                padding: EdgeInsets.symmetric(horizontal: hPad),
                                child: DestinationSearchBar(
                                  onSearchTap: () => _openPage(
                                    const TravoraSearchScreen(),
                                    routeName: TravoraSearchScreen.routeName,
                                  ),
                                  onFilterTap: _openFilterSheet,
                                ),
                              ),
                            ),

                            // 3. بقية الأقسام بترتيب التصميم المرجعي
                            Padding(
                              padding: EdgeInsets.fromLTRB(hPad, 0, hPad, 112),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  // الوصول السريع (4 بطاقات متساوية بأيقونات SVG)
                                  QuickAccessSection(
                                    onToursTap: () => _openPage(
                                      const ExploreActivitiesScreen(),
                                    ),
                                    onGuidesTap: () => _openPage(
                                      const DestinationsScreen(),
                                    ),
                                    onTransportTap: () => _openPage(
                                      const TransportScreen(),
                                    ),
                                    onHotelsTap: () => _openPage(
                                      const HotelsScreen(),
                                    ),
                                  ),
                                  const SizedBox(height: 22),

                                  // أحدث رحلاتك (بيانات حية من API + حالات Loading/Error/Empty)
                                  UpcomingTripsSection(
                                    loading: _loading,
                                    error: _error,
                                    trips: _trips,
                                    onRetry: _loadOverview,
                                    onExploreDestinations: () => _openPage(
                                      const DestinationsScreen(),
                                    ),
                                    onOpenTripDetails: (_) => _openPage(
                                      const MyTripsScreen(),
                                    ),
                                  ),
                                  const SizedBox(height: 22),

                                  // عروض خاصة ومميزة
                                  SpecialOffersBanner(
                                    onExploreOffers: () => _openPage(
                                      const HotelsScreen(),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),

                  // زر الدعم الفني العائم أسفل الشاشة
                  Positioned(
                    left: 16,
                    bottom: 16,
                    child: FloatingSupportButton(
                      onTap: () => _openPage(const SupportScreen()),
                    ),
                  ),
                ],
              );
            },
          ),
        ),
      ),
    );
  }
}
