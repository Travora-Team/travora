import 'package:my_app/core/core.dart';

class HomeTripCardModel {
  final String id;
  final String title;
  final String dateLabel;
  final String guestsLabel;
  final String statusLabel;
  final bool isUpcoming;
  final String imageAsset;
  final String serviceType;

  const HomeTripCardModel({
    required this.id,
    required this.title,
    required this.dateLabel,
    required this.guestsLabel,
    required this.statusLabel,
    required this.isUpcoming,
    required this.imageAsset,
    required this.serviceType,
  });
}

class HomeOverviewResult {
  final List<HomeTripCardModel> trips;
  final int unreadNotifications;

  const HomeOverviewResult({
    required this.trips,
    required this.unreadNotifications,
  });
}

/// خدمة جلب البيانات الحية للصفحة الرئيسية من الخادم الفعلي (بدون بيانات وهمية)
class HomeDataService {
  HomeDataService._();

  static Future<HomeOverviewResult> fetchOverview() async {
    final visitorId = await TravoraApiClient.getVisitorId();
    final res = await TravoraApiClient.get(
      '/api/traveler/my-trips?visitorId=${Uri.encodeComponent(visitorId)}',
    );
    final data = res['data'];
    final trips = <HomeTripCardModel>[];

    if (data is Map<String, dynamic>) {
      final bookings = data['bookings'];
      if (bookings is List) {
        for (final item in bookings.whereType<Map<String, dynamic>>()) {
          final status = (item['status'] ?? 'confirmed').toString();
          final guests = (item['guestsCount'] as num?)?.toInt() ?? 2;
          final room = (item['roomName'] ?? '').toString().trim();
          final date =
              (item['checkIn'] ?? item['checkInDate'] ?? '').toString();
          trips.add(
            HomeTripCardModel(
              id: (item['id'] ?? '').toString(),
              title: (item['title'] ??
                      item['hotelName'] ??
                      item['serviceTitle'] ??
                      'حجز Travora')
                  .toString(),
              dateLabel: date.isNotEmpty ? date : 'قريباً',
              guestsLabel: room.isNotEmpty
                  ? '$guests مسافرين • $room'
                  : '$guests مسافرين',
              statusLabel: status == 'cancelled'
                  ? 'ملغاة'
                  : status == 'pending'
                      ? 'قيد التأكيد'
                      : 'قادمة',
              isUpcoming: status != 'cancelled',
              imageAsset: 'assets/images/travora_home_cairo_trip.webp',
              serviceType: (item['serviceType'] ?? 'hotel').toString(),
            ),
          );
        }
      }

      final plans = data['savedPlans'];
      if (plans is List) {
        for (final item in plans.whereType<Map<String, dynamic>>()) {
          final days = (item['days'] as num?)?.toInt() ?? 3;
          final city =
              (item['city_name_ar'] ?? item['cityNameAr'] ?? 'مصر').toString();
          trips.add(
            HomeTripCardModel(
              id: (item['id'] ?? '').toString(),
              title: (item['title_ar'] ?? item['titleAr'] ?? 'رحلة $city')
                  .toString(),
              dateLabel: '$days أيام • $city',
              guestsLabel: 'خطة رحلة مخصصة',
              statusLabel: 'قادمة',
              isUpcoming: true,
              imageAsset: 'assets/images/travora_home_cairo_trip.webp',
              serviceType: 'plan',
            ),
          );
        }
      }
    }

    return HomeOverviewResult(
      trips: trips,
      unreadNotifications: TravoraNotifications.unreadCount,
    );
  }
}
