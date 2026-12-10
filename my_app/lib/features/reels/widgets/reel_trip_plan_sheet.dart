import 'package:flutter/material.dart';
import 'package:my_app/features/reels/models/reel_models.dart';
import 'package:my_app/features/reels/services/reels_service.dart';
import 'package:my_app/features/trips/my_trips_screen.dart';

/// نافذة بناء خطة الرحلة الذكية من الريل (TF-IDF Cosine Similarity)
class ReelTripPlanSheet extends StatefulWidget {
  final ReelItem reel;
  final Future<ReelTripPlan> Function(String reelId, int days)?
      planLoaderOverride;
  final Future<void> Function(ReelTripPlan plan)? savePlanOverride;

  const ReelTripPlanSheet({
    super.key,
    required this.reel,
    this.planLoaderOverride,
    this.savePlanOverride,
  });

  @override
  State<ReelTripPlanSheet> createState() => _ReelTripPlanSheetState();
}

class _ReelTripPlanSheetState extends State<ReelTripPlanSheet> {
  int _days = 3;
  bool _loading = true;
  bool _saving = false;
  String? _error;
  ReelTripPlan? _plan;

  @override
  void initState() {
    super.initState();
    _loadPlan(_days);
  }

  Future<void> _loadPlan(int days) async {
    setState(() {
      _days = days;
      _loading = true;
      _error = null;
    });
    try {
      final loader = widget.planLoaderOverride ??
          (id, d) => ReelsService.buildTripPlan(reelId: id, days: d);
      final plan = await loader(widget.reel.id, days);
      if (!mounted) return;
      setState(() {
        _plan = plan;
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

  Future<void> _savePlan() async {
    final plan = _plan;
    if (plan == null || _saving) return;
    setState(() => _saving = true);
    try {
      final saver = widget.savePlanOverride ?? ReelsService.saveTripPlan;
      await saver(plan);
      if (!mounted) return;
      Navigator.pop(context);
      Navigator.push(
        context,
        MaterialPageRoute(builder: (_) => const MyTripsScreen()),
      );
    } catch (err) {
      if (!mounted) return;
      setState(() => _saving = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(err.toString())),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Container(
        constraints: BoxConstraints(
          maxHeight: MediaQuery.sizeOf(context).height * 0.86,
        ),
        padding: const EdgeInsets.fromLTRB(18, 12, 18, 20),
        decoration: const BoxDecoration(
          color: Colors.white,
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
                    color: const Color(0xFFD9E7FA),
                    borderRadius: BorderRadius.circular(4),
                  ),
                ),
              ),
              const SizedBox(height: 12),

              // الرأس
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(0xFFE8FFFB),
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(
                              color: const Color(0xFF99F6E4),
                            ),
                          ),
                          child: const Text(
                            '✨ خطة ذكية فورية من الريل (TF-IDF)',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              color: Color(0xFF00806B),
                            ),
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          'خطتك إلى «${widget.reel.placeNameAr}»',
                          style: const TextStyle(
                            fontSize: 17,
                            fontWeight: FontWeight.w900,
                            color: Color(0xFF082F70),
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: () => Navigator.pop(context),
                    icon: const Icon(
                      Icons.close_rounded,
                      color: Color(0xFF8399BA),
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 10),

              // مبدل عدد الأيام
              Row(
                children: [2, 3, 4].map((d) {
                  final active = _days == d;
                  return Expanded(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      child: ChoiceChip(
                        label: Center(child: Text('$d أيام')),
                        selected: active,
                        selectedColor: const Color(0xFF0878E8),
                        backgroundColor: const Color(0xFFEEF6FF),
                        side: BorderSide.none,
                        labelStyle: TextStyle(
                          fontWeight: FontWeight.w800,
                          color:
                              active ? Colors.white : const Color(0xFF082F70),
                        ),
                        onSelected: (_) => _loadPlan(d),
                      ),
                    ),
                  );
                }).toList(),
              ),

              const SizedBox(height: 12),

              if (_loading)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 42),
                  child: Column(
                    children: [
                      CircularProgressIndicator(color: Color(0xFF0878E8)),
                      SizedBox(height: 12),
                      Text(
                        'جارٍ مطابقة الفنادق والمطاعم والمرشدين والنقل...',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontSize: 12.5,
                          color: Color(0xFF64748B),
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                )
              else if (_error != null)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 28),
                  child: Column(
                    children: [
                      Text(
                        _error!,
                        textAlign: TextAlign.center,
                        style: const TextStyle(color: Color(0xFFE53945)),
                      ),
                      const SizedBox(height: 12),
                      ElevatedButton(
                        onPressed: () => _loadPlan(_days),
                        child: const Text('إعادة المحاولة'),
                      ),
                    ],
                  ),
                )
              else if (_plan != null)
                Flexible(
                  child: SingleChildScrollView(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        if (_plan!.summaryAr.isNotEmpty)
                          Container(
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: const Color(0xFFEEF6FF),
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(
                                color: const Color(0xFFC0DCFC),
                              ),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  _plan!.summaryAr,
                                  style: const TextStyle(
                                    fontSize: 12.5,
                                    height: 1.5,
                                    color: Color(0xFF082F70),
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                                if (_plan!.extractedKeywords.isNotEmpty) ...[
                                  const SizedBox(height: 8),
                                  Wrap(
                                    spacing: 6,
                                    runSpacing: 4,
                                    children: _plan!.extractedKeywords
                                        .take(6)
                                        .map(
                                          (kw) => Container(
                                            padding: const EdgeInsets.symmetric(
                                              horizontal: 8,
                                              vertical: 3,
                                            ),
                                            decoration: BoxDecoration(
                                              color: Colors.white,
                                              borderRadius:
                                                  BorderRadius.circular(8),
                                            ),
                                            child: Text(
                                              '#$kw',
                                              style: const TextStyle(
                                                fontSize: 10.5,
                                                fontWeight: FontWeight.w800,
                                                color: Color(0xFF0878E8),
                                              ),
                                            ),
                                          ),
                                        )
                                        .toList(),
                                  ),
                                ],
                              ],
                            ),
                          ),
                        const SizedBox(height: 12),

                        // الخدمات المرشحة
                        ..._buildMatchedServices(_plan!.recommendedServices),

                        // الجدول اليومي
                        ..._plan!.itineraryDays.map(
                          (day) => Container(
                            margin: const EdgeInsets.only(bottom: 10),
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: const Color(0xFFF8FBFF),
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(
                                color: const Color(0xFFD9E7FA),
                              ),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  day.titleAr,
                                  style: const TextStyle(
                                    fontSize: 13.5,
                                    fontWeight: FontWeight.w900,
                                    color: Color(0xFF0878E8),
                                  ),
                                ),
                                const SizedBox(height: 8),
                                ...day.slots.map(
                                  (slot) => Padding(
                                    padding: const EdgeInsets.only(bottom: 6),
                                    child: Row(
                                      children: [
                                        Container(
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 8,
                                            vertical: 3,
                                          ),
                                          decoration: BoxDecoration(
                                            color: const Color(0xFFEEF6FF),
                                            borderRadius:
                                                BorderRadius.circular(8),
                                          ),
                                          child: Text(
                                            slot.time,
                                            style: const TextStyle(
                                              fontSize: 10.5,
                                              fontWeight: FontWeight.w800,
                                              color: Color(0xFF0878E8),
                                            ),
                                          ),
                                        ),
                                        const SizedBox(width: 8),
                                        Expanded(
                                          child: Text(
                                            slot.title,
                                            style: const TextStyle(
                                              fontSize: 12.5,
                                              fontWeight: FontWeight.w700,
                                              color: Color(0xFF082F70),
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),

                        // ملخص التكلفة وزر الحفظ
                        Container(
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: const Color(0xFFE8FFFB),
                            borderRadius: BorderRadius.circular(18),
                            border: Border.all(
                              color: const Color(0xFF99F6E4),
                            ),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              Text(
                                'التكلفة التقديرية (${_plan!.days} أيام): ${_plan!.totalEstimatedEgp} ج.م',
                                style: const TextStyle(
                                  fontSize: 15,
                                  fontWeight: FontWeight.w900,
                                  color: Color(0xFF082F70),
                                ),
                              ),
                              const SizedBox(height: 10),
                              SizedBox(
                                height: 46,
                                child: ElevatedButton.icon(
                                  key: const ValueKey('save_reel_plan_button'),
                                  onPressed: _saving ? null : _savePlan,
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: const Color(0xFF0878E8),
                                    foregroundColor: Colors.white,
                                    elevation: 0,
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(14),
                                    ),
                                  ),
                                  icon: const Icon(
                                    Icons.check_circle_outline_rounded,
                                    size: 19,
                                  ),
                                  label: Text(
                                    _saving
                                        ? 'جاري الحفظ...'
                                        : 'اعتماد الخطة وحفظها في رحلاتي',
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w800,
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
                ),
            ],
          ),
        ),
      ),
    );
  }

  List<Widget> _buildMatchedServices(
    Map<String, Map<String, dynamic>> services,
  ) {
    final labels = {
      'hotel': ('🏨 إقامة فندقية', Icons.hotel_rounded),
      'restaurant': ('🍽️ مطعم وضيافة', Icons.restaurant_rounded),
      'guide': ('🧭 مرشد سياحي', Icons.tour_rounded),
      'transport': ('🚘 نقل سياحي', Icons.directions_car_rounded),
    };
    final widgets = <Widget>[];
    for (final entry in services.entries) {
      final meta = labels[entry.key];
      if (meta == null) continue;
      final item = entry.value;
      final name = (item['nameAr'] ?? '').toString();
      final match = item['matchPercent'] ?? 90;
      widgets.add(
        Container(
          margin: const EdgeInsets.only(bottom: 8),
          padding: const EdgeInsets.all(11),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: const Color(0xFFD9E7FA)),
          ),
          child: Row(
            children: [
              Icon(meta.$2, color: const Color(0xFF0878E8), size: 20),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      meta.$1,
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                        color: Color(0xFF0878E8),
                      ),
                    ),
                    Text(
                      name,
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w800,
                        color: Color(0xFF082F70),
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: const Color(0xFFE8FFFB),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  'تطابق $match%',
                  style: const TextStyle(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w900,
                    color: Color(0xFF00806B),
                  ),
                ),
              ),
            ],
          ),
        ),
      );
    }
    return widgets;
  }
}

/// نافذة تفاصيل الريل والوجهة والميزانية
class ReelDetailsSheet extends StatelessWidget {
  final ReelItem reel;
  final VoidCallback onBuildPlan;

  const ReelDetailsSheet({
    super.key,
    required this.reel,
    required this.onBuildPlan,
  });

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Container(
        padding: const EdgeInsets.fromLTRB(20, 14, 20, 24),
        decoration: const BoxDecoration(
          color: Colors.white,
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
                    color: const Color(0xFFD9E7FA),
                    borderRadius: BorderRadius.circular(4),
                  ),
                ),
              ),
              const SizedBox(height: 14),
              Text(
                reel.placeNameAr,
                style: const TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w900,
                  color: Color(0xFF082F70),
                ),
              ),
              const SizedBox(height: 6),
              Text(
                '📍 ${reel.cityNameAr} • ${reel.categoryAr} • ★ ${reel.rating.toStringAsFixed(1)}',
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                  color: Color(0xFF0878E8),
                ),
              ),
              if (reel.shortInfoAr.isNotEmpty) ...[
                const SizedBox(height: 10),
                Text(
                  reel.shortInfoAr,
                  style: const TextStyle(
                    fontSize: 13.5,
                    height: 1.55,
                    color: Color(0xFF5674A0),
                  ),
                ),
              ],
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  if (reel.estimatedBudgetEgp > 0)
                    _DetailChip(
                      icon: Icons.payments_outlined,
                      text:
                          'الميزانية التقديرية: ${reel.estimatedBudgetEgp} ج.م',
                    ),
                  if (reel.bestTimeAr.isNotEmpty)
                    _DetailChip(
                      icon: Icons.schedule_rounded,
                      text: reel.bestTimeAr,
                    ),
                  _DetailChip(
                    icon: Icons.visibility_outlined,
                    text: '${reel.viewsCount} مشاهدة',
                  ),
                ],
              ),
              const SizedBox(height: 18),
              SizedBox(
                height: 48,
                child: ElevatedButton.icon(
                  onPressed: () {
                    Navigator.pop(context);
                    onBuildPlan();
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF0878E8),
                    foregroundColor: Colors.white,
                    elevation: 0,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                    ),
                  ),
                  icon: const Icon(Icons.auto_awesome_rounded, size: 18),
                  label: const Text(
                    'بناء خطة رحلة ذكية من هذا الريل',
                    style: TextStyle(fontWeight: FontWeight.w800),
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

class _DetailChip extends StatelessWidget {
  final IconData icon;
  final String text;

  const _DetailChip({required this.icon, required this.text});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: const Color(0xFFEEF6FF),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFD9E7FA)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 15, color: const Color(0xFF0878E8)),
          const SizedBox(width: 5),
          Text(
            text,
            style: const TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: Color(0xFF082F70),
            ),
          ),
        ],
      ),
    );
  }
}
