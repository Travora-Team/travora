import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:my_app/core/core.dart';
import 'package:my_app/features/destinations/destination_details_screen.dart';
import 'package:my_app/features/destinations/destinations_screen.dart';
import 'package:my_app/features/experiences/explore_activities_screen.dart';
import 'package:my_app/features/home/widgets/floating_support_button.dart';
import 'package:my_app/features/home/widgets/home_header.dart';
import 'package:my_app/features/home/widgets/quick_access_section.dart';
import 'package:my_app/features/hotels/hotels_screen.dart';
import 'package:my_app/features/support/support_screen.dart';
import 'package:my_app/features/transport/transport_screen.dart';

class _SearchResultItem {
  final String title;
  final String subtitle;
  final String type;
  final IconData icon;

  const _SearchResultItem({
    required this.title,
    required this.subtitle,
    required this.type,
    required this.icon,
  });
}

class _PopularDestination {
  final String title;
  final String country;
  final String imageAsset;

  const _PopularDestination({
    required this.title,
    required this.country,
    required this.imageAsset,
  });
}

class TravoraSearchScreen extends StatefulWidget {
  static const String routeName = '/search';

  final bool enableRemoteSearch;

  const TravoraSearchScreen({super.key, this.enableRemoteSearch = true});

  @override
  State<TravoraSearchScreen> createState() => _TravoraSearchScreenState();
}

class _TravoraSearchScreenState extends State<TravoraSearchScreen> {
  static const String _recentKey = 'travora_recent_searches';

  final TextEditingController _searchController = TextEditingController();
  final FocusNode _searchFocus = FocusNode();

  String _query = '';
  String _activeCategory = 'الكل';
  List<String> _recentSearches = ['القاهرة', 'الأقصر', 'شرم الشيخ', 'أسوان'];
  List<_SearchResultItem> _liveResults = const [];
  bool _searchingApi = false;

  static const List<_PopularDestination> _popularDestinations = [
    _PopularDestination(
      title: 'القاهرة',
      country: 'مصر',
      imageAsset: 'assets/images/travora_home_cairo_trip.webp',
    ),
    _PopularDestination(
      title: 'شرم الشيخ',
      country: 'مصر',
      imageAsset: 'assets/images/dest_sharm.webp',
    ),
    _PopularDestination(
      title: 'الأقصر',
      country: 'مصر',
      imageAsset: 'assets/images/dest_luxor.webp',
    ),
    _PopularDestination(
      title: 'الجيزة والنيل',
      country: 'مصر',
      imageAsset: 'assets/images/travora_login_hero.webp',
    ),
  ];

  static const List<_SearchResultItem> _baseCatalog = [
    _SearchResultItem(
      title: 'القاهرة التاريخية',
      subtitle: 'الأهرامات، المتحف المصري، وجولات النيل',
      type: 'وجهات',
      icon: Icons.location_on_outlined,
    ),
    _SearchResultItem(
      title: 'الأقصر ومعبد الكرنك',
      subtitle: 'مدينة المائة باب والرحلات النيلية',
      type: 'جولات',
      icon: Icons.explore_outlined,
    ),
    _SearchResultItem(
      title: 'شرم الشيخ والبحر الأحمر',
      subtitle: 'منتجعات فاخرة، غوص، وأنشطة بحرية',
      type: 'فنادق',
      icon: Icons.hotel_outlined,
    ),
    _SearchResultItem(
      title: 'أسوان والنوبة',
      subtitle: 'هدوء النيل والمعابد الفرعونية',
      type: 'وجهات',
      icon: Icons.location_on_outlined,
    ),
    _SearchResultItem(
      title: 'توصيل مطار القاهرة',
      subtitle: 'سيارات سياحية مكيفة ومعتمدة',
      type: 'نقل',
      icon: Icons.directions_car_outlined,
    ),
  ];

  @override
  void initState() {
    super.initState();
    _loadRecentSearches();
  }

  @override
  void dispose() {
    _searchController.dispose();
    _searchFocus.dispose();
    super.dispose();
  }

  Future<void> _loadRecentSearches() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final saved = prefs.getStringList(_recentKey);
      if (mounted && saved != null && saved.isNotEmpty) {
        setState(() => _recentSearches = saved);
      }
    } catch (_) {
      // ignore
    }
  }

  Future<void> _saveRecentSearch(String term) async {
    final clean = term.trim();
    if (clean.length < 2) return;
    final updated = [
      clean,
      ..._recentSearches.where((item) => item != clean),
    ].take(6).toList();
    setState(() => _recentSearches = updated);
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setStringList(_recentKey, updated);
    } catch (_) {
      // ignore
    }
  }

  Future<void> _removeRecentSearch(String term) async {
    final updated = _recentSearches.where((item) => item != term).toList();
    setState(() => _recentSearches = updated);
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setStringList(_recentKey, updated);
    } catch (_) {
      // ignore
    }
  }

  Future<void> _runSearch(String value) async {
    setState(() => _query = value);
    final q = value.trim();
    if (q.length < 2 || !widget.enableRemoteSearch) {
      setState(() {
        _liveResults = const [];
        _searchingApi = false;
      });
      return;
    }

    setState(() => _searchingApi = true);
    try {
      final res = await TravoraApiClient.get(
        '/api/traveler/hotels?search=${Uri.encodeComponent(q)}',
      );
      final data = res['data'];
      final fetched = <_SearchResultItem>[];
      if (data is Map<String, dynamic> && data['hotels'] is List) {
        for (final h
            in (data['hotels'] as List).whereType<Map<String, dynamic>>()) {
          fetched.add(
            _SearchResultItem(
              title: (h['name_ar'] ?? '').toString(),
              subtitle: (h['destination_name'] ?? 'فندق معتمد').toString(),
              type: 'فنادق',
              icon: Icons.hotel_outlined,
            ),
          );
        }
      }
      if (!mounted) return;
      setState(() => _liveResults = fetched);
    } catch (_) {
      // Fallback smoothly to local filtered results
    } finally {
      if (mounted) setState(() => _searchingApi = false);
    }
  }

  List<_SearchResultItem> get _combinedResults {
    final q = _query.trim().toLowerCase();
    if (q.isEmpty) return const [];
    final localMatches = _baseCatalog.where((item) {
      final matchQuery = item.title.toLowerCase().contains(q) ||
          item.subtitle.toLowerCase().contains(q);
      final matchCat =
          _activeCategory == 'الكل' || item.type == _activeCategory;
      return matchQuery && matchCat;
    }).toList();

    final seen = <String>{};
    final merged = <_SearchResultItem>[];
    for (final item in [..._liveResults, ...localMatches]) {
      if (seen.add(item.title)) merged.add(item);
    }
    return merged;
  }

  void _openPage(Widget page) {
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => page));
  }

  void _openFilterSheet() {
    const categories = ['الكل', 'وجهات', 'فنادق', 'جولات', 'نقل'];
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.transparent,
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
                    'تصفية البحث',
                    style: TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w900,
                      color: TravoraHomeColors.deepNavy,
                    ),
                  ),
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: categories.map((cat) {
                      final active = _activeCategory == cat;
                      return ChoiceChip(
                        label: Text(cat),
                        selected: active,
                        selectedColor: TravoraHomeColors.primaryBlue,
                        backgroundColor: const Color(0xFFEEF5FF),
                        side: BorderSide.none,
                        labelStyle: TextStyle(
                          fontWeight: FontWeight.w700,
                          color: active
                              ? Colors.white
                              : TravoraHomeColors.deepNavy,
                        ),
                        onSelected: (_) {
                          setSheetState(() => _activeCategory = cat);
                          setState(() => _activeCategory = cat);
                        },
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 18),
                  SizedBox(
                    width: double.infinity,
                    height: 48,
                    child: ElevatedButton(
                      onPressed: () => Navigator.pop(sheetCtx),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: TravoraHomeColors.primaryBlue,
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(22),
                        ),
                      ),
                      child: const Text(
                        'تطبيق الفلتر',
                        style: TextStyle(fontWeight: FontWeight.w800),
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
    final isSearching = _query.trim().isNotEmpty;
    final results = _combinedResults;

    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        backgroundColor: TravoraHomeColors.background,
        body: GestureDetector(
          onTap: () => FocusScope.of(context).unfocus(),
          behavior: HitTestBehavior.translucent,
          child: TravoraAtmosphericBackground(
            child: LayoutBuilder(
              builder: (context, constraints) {
                final double hPad = constraints.maxWidth < 360 ? 14 : 18;

                return Stack(
                  children: [
                    const Positioned.fill(child: TravoraFloatingElements()),
                    const Positioned(
                      left: 0,
                      right: 0,
                      bottom: 0,
                      child: TravoraFooterIllustration(height: 112),
                    ),

                    Positioned.fill(
                      child: SingleChildScrollView(
                        keyboardDismissBehavior:
                            ScrollViewKeyboardDismissBehavior.onDrag,
                        physics: const BouncingScrollPhysics(),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            // 1. الهيرو العلوي المدمج مع الهيدر وحقل البحث
                            _SearchHeroBanner(
                              controller: _searchController,
                              focusNode: _searchFocus,
                              hasQuery: isSearching,
                              onBack: () {
                                if (Navigator.canPop(context)) {
                                  Navigator.pop(context);
                                }
                              },
                              onChanged: _runSearch,
                              onSubmitted: _saveRecentSearch,
                              onClear: () {
                                _searchController.clear();
                                _runSearch('');
                              },
                              onFilterTap: _openFilterSheet,
                            ),

                            Padding(
                              padding: EdgeInsets.fromLTRB(hPad, 12, hPad, 100),
                              child: isSearching
                                  ? _buildSearchResults(results)
                                  : _buildDiscoveryBody(),
                            ),
                          ],
                        ),
                      ),
                    ),

                    // زر الدعم العائم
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
      ),
    );
  }

  Widget _buildDiscoveryBody() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // 1. مقترحات لك
        Row(
          children: [
            Container(
              width: 4,
              height: 20,
              decoration: BoxDecoration(
                color: TravoraHomeColors.primaryBlue,
                borderRadius: BorderRadius.circular(4),
              ),
            ),
            const SizedBox(width: 8),
            const Text(
              'مقترحات لك',
              style: TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.w900,
                color: TravoraHomeColors.deepNavy,
              ),
            ),
          ],
        ),
        const SizedBox(height: 2),
        const Padding(
          padding: EdgeInsets.only(right: 12),
          child: Text(
            'وجهات وتجارب قد تعجبك',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: TravoraHomeColors.mutedText,
            ),
          ),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: QuickAccessCard(
                title: 'النقل\nالسياحي',
                svgAsset: 'assets/svg/qa_transport.svg',
                onTap: () => _openPage(const TransportScreen()),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: QuickAccessCard(
                title: 'جولات\nورحلات',
                svgAsset: 'assets/svg/qa_tours.svg',
                onTap: () => _openPage(const ExploreActivitiesScreen()),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: QuickAccessCard(
                title: 'فنادق\nومنتجعات',
                svgAsset: 'assets/svg/qa_hotels.svg',
                onTap: () => _openPage(const HotelsScreen()),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: QuickAccessCard(
                title: 'مرشدون\nسياحيون',
                svgAsset: 'assets/svg/qa_guides.svg',
                onTap: () => _openPage(const DestinationsScreen()),
              ),
            ),
          ],
        ),
        const SizedBox(height: 20),

        // 2. عمليات البحث الأخيرة
        if (_recentSearches.isNotEmpty) ...[
          const Row(
            children: [
              Icon(
                Icons.history_rounded,
                size: 19,
                color: TravoraHomeColors.deepNavy,
              ),
              SizedBox(width: 6),
              Expanded(
                child: Text(
                  'عمليات البحث الأخيرة',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w900,
                    color: TravoraHomeColors.deepNavy,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: _recentSearches.map((term) {
              return Container(
                decoration: BoxDecoration(
                  color: const Color(0xFFE6F2FF),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: TravoraHomeColors.border),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    InkWell(
                      onTap: () {
                        _searchController.text = term;
                        _runSearch(term);
                      },
                      borderRadius: const BorderRadius.horizontal(
                        right: Radius.circular(20),
                      ),
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(6, 7, 12, 7),
                        child: Text(
                          term,
                          style: const TextStyle(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w700,
                            color: TravoraHomeColors.deepNavy,
                          ),
                        ),
                      ),
                    ),
                    InkWell(
                      onTap: () => _removeRecentSearch(term),
                      borderRadius: const BorderRadius.horizontal(
                        left: Radius.circular(20),
                      ),
                      child: const Padding(
                        padding: EdgeInsets.fromLTRB(10, 7, 4, 7),
                        child: Icon(
                          Icons.close_rounded,
                          size: 15,
                          color: TravoraHomeColors.primaryBlue,
                        ),
                      ),
                    ),
                  ],
                ),
              );
            }).toList(),
          ),
          const SizedBox(height: 20),
        ],

        // 3. وجهات شهيرة (شبكة 2×2 بصور WebP خفيفة)
        const Row(
          children: [
            Icon(
              Icons.star_rounded,
              size: 20,
              color: TravoraHomeColors.primaryBlue,
            ),
            SizedBox(width: 6),
            Expanded(
              child: Text(
                'وجهات شهيرة',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 15.5,
                  fontWeight: FontWeight.w900,
                  color: TravoraHomeColors.deepNavy,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        GridView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          itemCount: _popularDestinations.length,
          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: 2,
            mainAxisSpacing: 10,
            crossAxisSpacing: 10,
            childAspectRatio: 1.55,
          ),
          itemBuilder: (_, index) {
            final dest = _popularDestinations[index];
            return _PopularDestinationCard(
              destination: dest,
              onTap: () => _openPage(const DestinationDetailsScreen()),
            );
          },
        ),
        const SizedBox(height: 18),

        // 4. بانر اكتشف المزيد من الوجهات
        _DiscoverMoreBanner(
          onTap: () => _openPage(const DestinationsScreen()),
        ),
      ],
    );
  }

  Widget _buildSearchResults(List<_SearchResultItem> results) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (_searchingApi)
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 16),
            child: Center(
              child: CircularProgressIndicator(
                strokeWidth: 2.2,
                color: TravoraHomeColors.primaryBlue,
              ),
            ),
          )
        else if (results.isEmpty)
          Container(
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(24),
              border: Border.all(color: TravoraHomeColors.border),
            ),
            child: const Column(
              children: [
                Icon(
                  Icons.search_off_rounded,
                  size: 40,
                  color: TravoraHomeColors.mutedText,
                ),
                SizedBox(height: 8),
                Text(
                  'لا توجد نتائج مطابقة لبحثك',
                  style: TextStyle(
                    fontSize: 14.5,
                    fontWeight: FontWeight.w800,
                    color: TravoraHomeColors.deepNavy,
                  ),
                ),
                SizedBox(height: 4),
                Text(
                  'جرّب البحث باسم مدينة مثل القاهرة، الأقصر، أو شرم الشيخ',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 12,
                    color: TravoraHomeColors.mutedText,
                  ),
                ),
              ],
            ),
          )
        else
          ...results.map(
            (item) => Container(
              margin: const EdgeInsets.only(bottom: 10),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: TravoraHomeColors.border),
              ),
              child: ListTile(
                onTap: () {
                  _saveRecentSearch(_query);
                  if (item.type == 'فنادق') {
                    _openPage(const HotelsScreen());
                  } else if (item.type == 'نقل') {
                    _openPage(const TransportScreen());
                  } else {
                    _openPage(const DestinationDetailsScreen());
                  }
                },
                leading: Container(
                  width: 42,
                  height: 42,
                  decoration: BoxDecoration(
                    color: const Color(0xFFEAF4FF),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: Icon(
                    item.icon,
                    color: TravoraHomeColors.primaryBlue,
                    size: 21,
                  ),
                ),
                title: Text(
                  item.title,
                  style: const TextStyle(
                    fontWeight: FontWeight.w800,
                    fontSize: 14,
                    color: TravoraHomeColors.deepNavy,
                  ),
                ),
                subtitle: Text(
                  item.subtitle,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 12,
                    color: TravoraHomeColors.mutedText,
                  ),
                ),
                trailing: const Icon(
                  Icons.chevron_left_rounded,
                  color: TravoraHomeColors.primaryBlue,
                ),
              ),
            ),
          ),
      ],
    );
  }
}

class _SearchHeroBanner extends StatelessWidget {
  final TextEditingController controller;
  final FocusNode focusNode;
  final bool hasQuery;
  final VoidCallback onBack;
  final ValueChanged<String> onChanged;
  final ValueChanged<String> onSubmitted;
  final VoidCallback onClear;
  final VoidCallback onFilterTap;

  const _SearchHeroBanner({
    required this.controller,
    required this.focusNode,
    required this.hasQuery,
    required this.onBack,
    required this.onChanged,
    required this.onSubmitted,
    required this.onClear,
    required this.onFilterTap,
  });

  @override
  Widget build(BuildContext context) {
    final topInset = MediaQuery.paddingOf(context).top;
    return SizedBox(
      height: 256 + topInset,
      width: double.infinity,
      child: Stack(
        fit: StackFit.expand,
        children: [
          Image.asset(
            'assets/images/travora_login_hero.webp',
            fit: BoxFit.cover,
            alignment: const Alignment(0.0, 0.35),
          ),
          const DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [
                  Color(0xF5C7E5FF),
                  Color(0xE0E4F2FF),
                  Color(0x38EAF6FF),
                  Color(0xEEF1F7FF),
                ],
                stops: [0.0, 0.34, 0.72, 1.0],
              ),
            ),
          ),
          SafeArea(
            bottom: false,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 0),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  // الهيدر العلوي الموحد: شعار Travora الأصلي + زر الرجوع الدائري الزجاجي
                  Row(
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
                      Tooltip(
                        message: 'رجوع',
                        child: Material(
                          color: Colors.white.withValues(alpha: 0.86),
                          shape: const CircleBorder(),
                          child: InkWell(
                            key: const ValueKey('search_back_button'),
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
                                color: TravoraHomeColors.primaryBlue,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  Container(
                    height: 52,
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.96),
                      borderRadius: BorderRadius.circular(28),
                      border: Border.all(color: TravoraHomeColors.border),
                      boxShadow: const [
                        BoxShadow(
                          color: Color(0x18082F70),
                          blurRadius: 20,
                          offset: Offset(0, 8),
                        ),
                      ],
                    ),
                    child: Row(
                      children: [
                        const Padding(
                          padding: EdgeInsets.only(right: 16, left: 8),
                          child: Icon(
                            Icons.search_rounded,
                            color: TravoraHomeColors.deepNavy,
                            size: 22,
                          ),
                        ),
                        Expanded(
                          child: TextField(
                            controller: controller,
                            focusNode: focusNode,
                            onChanged: onChanged,
                            onSubmitted: onSubmitted,
                            textInputAction: TextInputAction.search,
                            style: const TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.w700,
                              color: TravoraHomeColors.deepNavy,
                            ),
                            decoration: const InputDecoration(
                              hintText: 'إلى أين تود الذهاب؟',
                              hintStyle: TextStyle(
                                fontSize: 13.5,
                                color: TravoraHomeColors.mutedText,
                              ),
                              border: InputBorder.none,
                              enabledBorder: InputBorder.none,
                              focusedBorder: InputBorder.none,
                              filled: false,
                              contentPadding:
                                  EdgeInsets.symmetric(vertical: 14),
                            ),
                          ),
                        ),
                        if (hasQuery)
                          IconButton(
                            tooltip: 'مسح',
                            onPressed: onClear,
                            icon: const Icon(
                              Icons.close_rounded,
                              size: 19,
                              color: TravoraHomeColors.mutedText,
                            ),
                          ),
                        Container(
                          width: 1,
                          height: 22,
                          color: TravoraHomeColors.border,
                        ),
                        IconButton(
                          tooltip: 'تصفية البحث',
                          onPressed: onFilterTap,
                          icon: const Icon(
                            Icons.tune_rounded,
                            size: 21,
                            color: TravoraHomeColors.deepNavy,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _PopularDestinationCard extends StatelessWidget {
  final _PopularDestination destination;
  final VoidCallback onTap;

  const _PopularDestinationCard({
    required this.destination,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      borderRadius: BorderRadius.circular(20),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(20),
        child: Container(
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            boxShadow: const [
              BoxShadow(
                color: Color(0x16082F70),
                blurRadius: 14,
                offset: Offset(0, 6),
              ),
            ],
          ),
          child: Stack(
            fit: StackFit.expand,
            children: [
              Image.asset(destination.imageAsset, fit: BoxFit.cover),
              const DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [
                      Color(0x05000000),
                      Color(0x30082F70),
                      Color(0xB8082F70),
                    ],
                    stops: [0.0, 0.5, 1.0],
                  ),
                ),
              ),
              Positioned(
                right: 10,
                left: 10,
                bottom: 10,
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    const Icon(
                      Icons.location_on_rounded,
                      color: Colors.white,
                      size: 16,
                    ),
                    const SizedBox(width: 4),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            destination.title,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w900,
                              color: Colors.white,
                            ),
                          ),
                          Text(
                            destination.country,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w600,
                              color: Color(0xDDFFFFFF),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _DiscoverMoreBanner extends StatelessWidget {
  final VoidCallback onTap;

  const _DiscoverMoreBanner({required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      borderRadius: BorderRadius.circular(24),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(24),
        child: Container(
          height: 104,
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(24),
            gradient: const LinearGradient(
              begin: Alignment.centerRight,
              end: Alignment.centerLeft,
              colors: [
                TravoraHomeColors.primaryBlue,
                Color(0xFF0A85E8),
                TravoraHomeColors.cyan,
              ],
            ),
            boxShadow: const [
              BoxShadow(
                color: Color(0x330868D7),
                blurRadius: 18,
                offset: Offset(0, 8),
              ),
            ],
          ),
          child: Stack(
            children: [
              Positioned.fill(
                child: Opacity(
                  opacity: 0.22,
                  child: Image.asset(
                    'assets/images/travora_home_sky.webp',
                    fit: BoxFit.cover,
                  ),
                ),
              ),
              Positioned(
                left: -8,
                top: 0,
                bottom: 0,
                child: IgnorePointer(
                  child: SvgPicture.asset(
                    'assets/svg/offers_travel_globe.svg',
                    width: 130,
                    fit: BoxFit.contain,
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 18),
                child: Row(
                  children: [
                    const Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Text(
                            'اكتشف المزيد من الوجهات',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 16.5,
                              fontWeight: FontWeight.w900,
                              color: Colors.white,
                            ),
                          ),
                          SizedBox(height: 3),
                          Text(
                            'رحلات لا تُنسى في جميع أنحاء العالم',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: Color(0xE6FFFFFF),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 12),
                    Container(
                      width: 40,
                      height: 40,
                      decoration: const BoxDecoration(
                        shape: BoxShape.circle,
                        color: Colors.white,
                      ),
                      child: const Icon(
                        Icons.chevron_left_rounded,
                        color: TravoraHomeColors.primaryBlue,
                        size: 24,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
