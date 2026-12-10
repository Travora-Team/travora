import 'package:flutter/material.dart';
import 'package:my_app/features/home/services/home_data_service.dart';
import 'package:my_app/features/home/widgets/home_header.dart';

class UpcomingTripsSection extends StatefulWidget {
  final bool loading;
  final String? error;
  final List<HomeTripCardModel> trips;
  final VoidCallback onRetry;
  final VoidCallback onExploreDestinations;
  final ValueChanged<HomeTripCardModel> onOpenTripDetails;

  const UpcomingTripsSection({
    super.key,
    required this.loading,
    required this.trips,
    required this.onRetry,
    required this.onExploreDestinations,
    required this.onOpenTripDetails,
    this.error,
  });

  @override
  State<UpcomingTripsSection> createState() => _UpcomingTripsSectionState();
}

class _UpcomingTripsSectionState extends State<UpcomingTripsSection> {
  final PageController _pageController = PageController();
  int _currentPage = 0;

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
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
              'أحدث رحلاتك',
              style: TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.w900,
                color: TravoraHomeColors.deepNavy,
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        if (widget.loading)
          _buildLoadingCard()
        else if (widget.error != null)
          _buildErrorCard()
        else if (widget.trips.isEmpty)
          _buildEmptyCard()
        else
          Column(
            children: [
              SizedBox(
                height: 176,
                child: PageView.builder(
                  controller: _pageController,
                  itemCount: widget.trips.length,
                  onPageChanged: (index) =>
                      setState(() => _currentPage = index),
                  itemBuilder: (_, index) {
                    final trip = widget.trips[index];
                    return Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 2),
                      child: UpcomingTripCard(
                        trip: trip,
                        onOpenDetails: () => widget.onOpenTripDetails(trip),
                      ),
                    );
                  },
                ),
              ),
              if (widget.trips.length > 1) ...[
                const SizedBox(height: 10),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: List.generate(widget.trips.length, (i) {
                    final active = i == _currentPage;
                    return AnimatedContainer(
                      duration: const Duration(milliseconds: 220),
                      margin: const EdgeInsets.symmetric(horizontal: 3),
                      width: active ? 18 : 6,
                      height: 6,
                      decoration: BoxDecoration(
                        color: active
                            ? TravoraHomeColors.primaryBlue
                            : TravoraHomeColors.border,
                        borderRadius: BorderRadius.circular(6),
                      ),
                    );
                  }),
                ),
              ],
            ],
          ),
      ],
    );
  }

  Widget _buildLoadingCard() {
    return Container(
      height: 150,
      width: double.infinity,
      decoration: BoxDecoration(
        color: TravoraHomeColors.surface,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: TravoraHomeColors.border),
      ),
      child: const Center(
        child: CircularProgressIndicator(
          strokeWidth: 2.4,
          color: TravoraHomeColors.primaryBlue,
        ),
      ),
    );
  }

  Widget _buildErrorCard() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: TravoraHomeColors.surface,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: TravoraHomeColors.border),
      ),
      child: Row(
        children: [
          const Icon(
            Icons.cloud_off_rounded,
            color: TravoraHomeColors.mutedText,
            size: 28,
          ),
          const SizedBox(width: 12),
          const Expanded(
            child: Text(
              'تعذر تحديث رحلاتك حالياً، يمكنك المحاولة مجدداً.',
              style: TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w600,
                color: TravoraHomeColors.text,
              ),
            ),
          ),
          TextButton(
            onPressed: widget.onRetry,
            child: const Text(
              'إعادة المحاولة',
              style: TextStyle(
                fontWeight: FontWeight.w800,
                color: TravoraHomeColors.primaryBlue,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildEmptyCard() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: TravoraHomeColors.surface,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: TravoraHomeColors.border),
        boxShadow: const [
          BoxShadow(
            color: Color(0x10082F70),
            blurRadius: 18,
            offset: Offset(0, 8),
          ),
        ],
      ),
      child: Row(
        children: [
          Container(
            width: 54,
            height: 54,
            decoration: BoxDecoration(
              color: const Color(0xFFEAF4FF),
              borderRadius: BorderRadius.circular(18),
            ),
            child: const Icon(
              Icons.luggage_rounded,
              color: TravoraHomeColors.primaryBlue,
              size: 28,
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'لا توجد رحلات قادمة بعد',
                  style: TextStyle(
                    fontSize: 14.5,
                    fontWeight: FontWeight.w800,
                    color: TravoraHomeColors.deepNavy,
                  ),
                ),
                const SizedBox(height: 3),
                const Text(
                  'استكشف الوجهات والفنادق وابدأ أول حجز لك بضغطة واحدة.',
                  style: TextStyle(
                    fontSize: 12,
                    color: TravoraHomeColors.mutedText,
                  ),
                ),
                const SizedBox(height: 10),
                SizedBox(
                  height: 36,
                  child: ElevatedButton(
                    onPressed: widget.onExploreDestinations,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: TravoraHomeColors.primaryBlue,
                      foregroundColor: Colors.white,
                      elevation: 0,
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(18),
                      ),
                    ),
                    child: const Text(
                      'استكشف الوجهات',
                      style: TextStyle(
                        fontSize: 12,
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
    );
  }
}

class UpcomingTripCard extends StatelessWidget {
  final HomeTripCardModel trip;
  final VoidCallback onOpenDetails;

  const UpcomingTripCard({
    super.key,
    required this.trip,
    required this.onOpenDetails,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: TravoraHomeColors.surface,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: TravoraHomeColors.border),
        boxShadow: const [
          BoxShadow(
            color: Color(0x12082F70),
            blurRadius: 18,
            offset: Offset(0, 8),
          ),
        ],
      ),
      child: Row(
        children: [
          // تفاصيل الرحلة يمين البطاقة
          Expanded(
            flex: 6,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: trip.isUpcoming
                        ? const Color(0xFFE7F5FF)
                        : const Color(0xFFFFF1F2),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 7,
                        height: 7,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: trip.isUpcoming
                              ? TravoraHomeColors.primaryBlue
                              : const Color(0xFFC62828),
                        ),
                      ),
                      const SizedBox(width: 6),
                      Text(
                        trip.statusLabel,
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: trip.isUpcoming
                              ? TravoraHomeColors.primaryBlue
                              : const Color(0xFFC62828),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  trip.title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w900,
                    color: TravoraHomeColors.deepNavy,
                  ),
                ),
                const SizedBox(height: 6),
                Row(
                  children: [
                    const Icon(
                      Icons.calendar_today_outlined,
                      size: 14,
                      color: TravoraHomeColors.mutedText,
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        trip.dateLabel,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: TravoraHomeColors.text,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                Row(
                  children: [
                    const Icon(
                      Icons.people_outline_rounded,
                      size: 15,
                      color: TravoraHomeColors.mutedText,
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        trip.guestsLabel,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: TravoraHomeColors.text,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(width: 10),
          // صورة الوجهة + زر عرض التفاصيل يسار البطاقة
          Expanded(
            flex: 5,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(18),
              child: Stack(
                fit: StackFit.expand,
                children: [
                  Image.asset(
                    trip.imageAsset,
                    fit: BoxFit.cover,
                  ),
                  Positioned(
                    left: 8,
                    right: 8,
                    bottom: 8,
                    child: Material(
                      color: Colors.white.withValues(alpha: 0.94),
                      borderRadius: BorderRadius.circular(16),
                      child: InkWell(
                        onTap: onOpenDetails,
                        borderRadius: BorderRadius.circular(16),
                        child: const Padding(
                          padding: EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 6,
                          ),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Flexible(
                                child: Text(
                                  'عرض التفاصيل',
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w800,
                                    color: TravoraHomeColors.deepNavy,
                                  ),
                                ),
                              ),
                              SizedBox(width: 2),
                              Icon(
                                Icons.chevron_right_rounded,
                                size: 15,
                                color: TravoraHomeColors.primaryBlue,
                              ),
                            ],
                          ),
                        ),
                      ),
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
