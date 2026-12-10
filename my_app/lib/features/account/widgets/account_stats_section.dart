import 'package:flutter/material.dart';
import 'package:my_app/features/account/widgets/account_palette.dart';

/// بطاقة إحصائية واحدة قابلة لإعادة الاستخدام (حجوزات / أماكن محفوظة / رحلات)
class AccountStatCard extends StatelessWidget {
  final int count;
  final String label;
  final IconData icon;
  final bool isLoading;
  final VoidCallback onTap;

  const AccountStatCard({
    super.key,
    required this.count,
    required this.label,
    required this.icon,
    required this.isLoading,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AccountPalette.surface,
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(18),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 14),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: AccountPalette.border),
            boxShadow: const [
              BoxShadow(
                color: Color(0x0D082F70),
                blurRadius: 14,
                offset: Offset(0, 6),
              ),
            ],
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 34,
                height: 34,
                decoration: BoxDecoration(
                  color: AccountPalette.lightBlue,
                  borderRadius: BorderRadius.circular(11),
                ),
                child: Icon(
                  icon,
                  size: 18,
                  color: AccountPalette.primaryBlue,
                ),
              ),
              const SizedBox(height: 8),
              if (isLoading)
                Container(
                  width: 28,
                  height: 22,
                  decoration: BoxDecoration(
                    color: AccountPalette.lightBlue,
                    borderRadius: BorderRadius.circular(6),
                  ),
                )
              else
                Text(
                  '$count',
                  style: const TextStyle(
                    fontSize: 21,
                    fontWeight: FontWeight.w900,
                    color: AccountPalette.primaryBlue,
                    height: 1.1,
                  ),
                ),
              const SizedBox(height: 4),
              Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                textAlign: TextAlign.center,
                style: const TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w700,
                  color: AccountPalette.subtitleText,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// قسم الإحصائيات الثلاثي أسفل بطاقة الملف الشخصي
class AccountStatsSection extends StatelessWidget {
  final int bookingsCount;
  final int savedPlacesCount;
  final int tripsCount;
  final bool isLoading;
  final VoidCallback onBookingsTap;
  final VoidCallback onSavedTap;
  final VoidCallback onTripsTap;

  const AccountStatsSection({
    super.key,
    required this.bookingsCount,
    required this.savedPlacesCount,
    required this.tripsCount,
    required this.isLoading,
    required this.onBookingsTap,
    required this.onSavedTap,
    required this.onTripsTap,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      key: const ValueKey('account_stats_section'),
      children: [
        Expanded(
          child: AccountStatCard(
            key: const ValueKey('stat_bookings'),
            count: bookingsCount,
            label: 'حجوزات',
            icon: Icons.event_available_rounded,
            isLoading: isLoading,
            onTap: onBookingsTap,
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: AccountStatCard(
            key: const ValueKey('stat_saved_places'),
            count: savedPlacesCount,
            label: 'أماكن محفوظة',
            icon: Icons.favorite_border_rounded,
            isLoading: isLoading,
            onTap: onSavedTap,
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: AccountStatCard(
            key: const ValueKey('stat_trips'),
            count: tripsCount,
            label: 'رحلات',
            icon: Icons.flight_takeoff_rounded,
            isLoading: isLoading,
            onTap: onTripsTap,
          ),
        ),
      ],
    );
  }
}
