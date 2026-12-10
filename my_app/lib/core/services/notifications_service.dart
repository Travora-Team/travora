import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:my_app/core/models/travora_notification.dart';
import 'package:my_app/core/services/travora_api_client.dart';

/// خدمة الإشعارات الحقيقية المرتبطة بنشاط المسافر في الخادم.
///
/// ملاحظة معمارية:
/// لا يوجد حالياً Endpoint مخصص للإشعارات (`/api/notifications`) ولا تكامل
/// Push/FCM في الخادم الخلفي. لذلك تستخرج هذه الخدمة إشعارات المسافر الفعلية
/// من بيانات `/api/traveler/my-trips` (الحجوزات، الخطط المحفوظة، وتذاكر الدعم)
/// وتحفظ حالة القراءة محلياً عبر `SharedPreferences`.
class TravoraNotifications {
  static const String _readIdsKey = 'travora_read_notification_ids';

  static final ValueNotifier<List<TravoraNotification>> items =
      ValueNotifier<List<TravoraNotification>>(const []);

  static int get unreadCount =>
      items.value.where((notification) => !notification.isRead).length;

  /// جلب الإشعارات الفعلية للمستخدم الحالي من الخادم.
  static Future<List<TravoraNotification>> fetchNotifications() async {
    final readIds = await _loadReadIds();
    late final Map<String, dynamic> data;
    try {
      data = await TravoraApiClient.get('/api/traveler/my-trips');
    } on TravoraApiException catch (e) {
      // في حال عدم تسجيل الدخول (401)، لا نعرض إشعارات وهمية في Production.
      if (e.statusCode == 401) {
        items.value = const [];
        return const [];
      }
      rethrow;
    }

    final built = <TravoraNotification>[];

    // 1. إشعارات الحجوزات الفعلية
    final bookings = data['bookings'];
    if (bookings is List) {
      for (final raw in bookings.whereType<Map<String, dynamic>>()) {
        final id = 'booking_${raw['id'] ?? ''}';
        final title = (raw['item_title'] ?? raw['itemTitle'] ?? 'حجزك السياحي')
            .toString();
        final status = (raw['status'] ?? 'confirmed').toString().toLowerCase();
        final createdAt = _parseDate(raw['created_at'] ?? raw['createdAt']);

        final isConfirmed = status == 'confirmed' || status == 'paid';
        final notifTitle = isConfirmed
            ? 'تأكيد الحجز'
            : status == 'cancelled'
                ? 'تحديث حالة الحجز'
                : 'تحديث الرحلة';
        final notifSub = isConfirmed
            ? 'تم تأكيد حجز $title بنجاح'
            : status == 'cancelled'
                ? 'تم إلغاء حجز $title'
                : 'حجزك في $title قيد المتابعة والتحديث';

        built.add(
          TravoraNotification(
            id: id,
            title: notifTitle,
            sub: notifSub,
            time: formatRelativeTime(createdAt),
            category: NotificationCategory.trips,
            type: isConfirmed
                ? NotificationType.bookingConfirmed
                : NotificationType.tripUpdated,
            isRead: readIds.contains(id),
            payloadId: (raw['id'] ?? '').toString(),
            createdAt: createdAt,
          ),
        );
      }
    }

    // 2. إشعارات خطط الرحلات المحفوظة
    final plans = data['savedPlans'];
    if (plans is List) {
      for (final raw in plans.whereType<Map<String, dynamic>>()) {
        final id = 'plan_${raw['id'] ?? ''}';
        final planTitle =
            (raw['title_ar'] ?? raw['titleAr'] ?? 'خطة رحلتك').toString();
        final city =
            (raw['city_name_ar'] ?? raw['cityNameAr'] ?? 'مصر').toString();
        final days = (raw['days'] as num?)?.toInt() ?? 3;
        final createdAt = _parseDate(raw['created_at'] ?? raw['createdAt']);

        built.add(
          TravoraNotification(
            id: id,
            title: 'تحديث الرحلة',
            sub: 'خطة $planTitle ($days أيام في $city) جاهزة للاستعراض',
            time: formatRelativeTime(createdAt),
            category: NotificationCategory.trips,
            type: NotificationType.tripUpdated,
            isRead: readIds.contains(id),
            payloadId: (raw['id'] ?? '').toString(),
            createdAt: createdAt,
          ),
        );
      }
    }

    // 3. إشعارات النظام وتذاكر الدعم الفني
    final tickets = data['supportTickets'];
    if (tickets is List) {
      for (final raw in tickets.whereType<Map<String, dynamic>>()) {
        final id = 'ticket_${raw['id'] ?? ''}';
        final subject = (raw['subject'] ?? 'طلب دعم فني').toString();
        final status = (raw['status'] ?? 'open').toString().toLowerCase();
        final createdAt = _parseDate(
          raw['updated_at'] ??
              raw['updatedAt'] ??
              raw['created_at'] ??
              raw['createdAt'],
        );

        built.add(
          TravoraNotification(
            id: id,
            title: status == 'resolved' || status == 'closed'
                ? 'تم الرد على طلب الدعم'
                : 'تحديث طلب الدعم',
            sub: subject,
            time: formatRelativeTime(createdAt),
            category: NotificationCategory.system,
            type: NotificationType.systemNotification,
            isRead: readIds.contains(id),
            payloadId: (raw['id'] ?? '').toString(),
            createdAt: createdAt,
          ),
        );
      }
    }

    built.sort((a, b) {
      final da = a.createdAt ?? DateTime.fromMillisecondsSinceEpoch(0);
      final db = b.createdAt ?? DateTime.fromMillisecondsSinceEpoch(0);
      return db.compareTo(da);
    });

    items.value = built;
    return built;
  }

  /// تحديد إشعار واحد كمقروء وتحديث شارة الإشعارات فوراً.
  static Future<void> markAsRead(String notificationId) async {
    final current = items.value;
    var changed = false;
    final updated = current.map((n) {
      if (n.effectiveId == notificationId && !n.isRead) {
        changed = true;
        return n.copyWith(isRead: true);
      }
      return n;
    }).toList();

    if (changed) {
      items.value = updated;
    }

    final readIds = await _loadReadIds();
    readIds.add(notificationId);
    await _saveReadIds(readIds);
  }

  /// تحديد جميع الإشعارات الحالية كمقروءة دون حذفها.
  static Future<void> markAllRead() async {
    final current = items.value;
    if (current.isEmpty) return;

    final readIds = await _loadReadIds();
    final updated = current.map((n) {
      readIds.add(n.effectiveId);
      return n.isRead ? n : n.copyWith(isRead: true);
    }).toList();

    items.value = updated;
    await _saveReadIds(readIds);
  }

  static Future<void> markAllAsRead() => markAllRead();

  static Future<Set<String>> _loadReadIds() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final list = prefs.getStringList(_readIdsKey);
      return list == null ? <String>{} : list.toSet();
    } catch (_) {
      return <String>{};
    }
  }

  static Future<void> _saveReadIds(Set<String> ids) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setStringList(_readIdsKey, ids.toList());
    } catch (_) {
      // نتجاهل أخطاء التخزين في بيئة الاختبارات المعزولة.
    }
  }

  static DateTime? _parseDate(dynamic value) {
    if (value == null) return null;
    if (value is DateTime) return value;
    return DateTime.tryParse(value.toString());
  }

  /// تنسيق الوقت النسبي باللغة العربية بشكل طبيعي وواضح.
  static String formatRelativeTime(DateTime? dateTime) {
    if (dateTime == null) return 'حديثاً';
    final diff = DateTime.now().difference(dateTime);
    if (diff.inMinutes < 1) return 'الآن';
    if (diff.inMinutes < 60) {
      final m = diff.inMinutes;
      if (m == 1) return 'منذ دقيقة';
      if (m == 2) return 'منذ دقيقتين';
      return 'منذ $m دقائق';
    }
    if (diff.inHours < 24) {
      final h = diff.inHours;
      if (h == 1) return 'منذ ساعة';
      if (h == 2) return 'منذ ساعتين';
      return 'منذ $h ساعات';
    }
    if (diff.inDays < 7) {
      final d = diff.inDays;
      if (d == 1) return 'منذ يوم واحد';
      if (d == 2) return 'منذ يومين';
      return 'منذ $d أيام';
    }
    if (diff.inDays < 30) {
      final w = (diff.inDays / 7).floor();
      if (w == 1) return 'منذ أسبوع';
      if (w == 2) return 'منذ أسبوعين';
      return 'منذ $w أسابيع';
    }
    final months = (diff.inDays / 30).floor();
    if (months == 1) return 'منذ شهر';
    return 'منذ $months أشهر';
  }
}
