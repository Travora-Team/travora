import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:my_app/features/home/widgets/home_header.dart';

class QuickAccessSection extends StatelessWidget {
  final VoidCallback onToursTap;
  final VoidCallback onGuidesTap;
  final VoidCallback onTransportTap;
  final VoidCallback onHotelsTap;

  const QuickAccessSection({
    super.key,
    required this.onToursTap,
    required this.onGuidesTap,
    required this.onTransportTap,
    required this.onHotelsTap,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const _HomeSectionTitle(title: 'الوصول السريع'),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: QuickAccessCard(
                title: 'الجولات\nوالرحلات',
                svgAsset: 'assets/svg/qa_tours.svg',
                onTap: onToursTap,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: QuickAccessCard(
                title: 'المرشدون\nالسياحيون',
                svgAsset: 'assets/svg/qa_guides.svg',
                onTap: onGuidesTap,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: QuickAccessCard(
                title: 'النقل\nالسياحي',
                svgAsset: 'assets/svg/qa_transport.svg',
                onTap: onTransportTap,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: QuickAccessCard(
                title: 'الفنادق\nوالمنتجعات',
                svgAsset: 'assets/svg/qa_hotels.svg',
                onTap: onHotelsTap,
              ),
            ),
          ],
        ),
      ],
    );
  }
}

class QuickAccessCard extends StatelessWidget {
  final String title;
  final String svgAsset;
  final VoidCallback onTap;

  const QuickAccessCard({
    super.key,
    required this.title,
    required this.svgAsset,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: TravoraHomeColors.surface,
      borderRadius: BorderRadius.circular(20),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(20),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 14),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            border: Border.all(
              color: TravoraHomeColors.border.withValues(alpha: 0.9),
            ),
            boxShadow: const [
              BoxShadow(
                color: Color(0x10082F70),
                blurRadius: 14,
                offset: Offset(0, 6),
              ),
            ],
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              SvgPicture.asset(
                svgAsset,
                width: 34,
                height: 34,
              ),
              const SizedBox(height: 8),
              Text(
                title,
                textAlign: TextAlign.center,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w800,
                  color: TravoraHomeColors.deepNavy,
                  height: 1.25,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _HomeSectionTitle extends StatelessWidget {
  final String title;

  const _HomeSectionTitle({required this.title});

  @override
  Widget build(BuildContext context) {
    return Row(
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
        Text(
          title,
          style: const TextStyle(
            fontSize: 17,
            fontWeight: FontWeight.w900,
            color: TravoraHomeColors.deepNavy,
          ),
        ),
      ],
    );
  }
}
