/// تصنيفات الإشعارات داخل شاشة الإشعارات
enum NotificationCategory {
  all,
  trips,
  offers,
  system,
}

extension NotificationCategoryX on NotificationCategory {
  String get labelAr {
    switch (this) {
      case NotificationCategory.all:
        return 'الكل';
      case NotificationCategory.trips:
        return 'الرحلات';
      case NotificationCategory.offers:
        return 'العروض';
      case NotificationCategory.system:
        return 'النظام';
    }
  }
}

/// أنواع الإشعارات المدعومة في تطبيق Travora
enum NotificationType {
  bookingConfirmed,
  tripUpdated,
  offerAvailable,
  travelTip,
  systemNotification,
}

extension NotificationTypeX on NotificationType {
  NotificationCategory get defaultCategory {
    switch (this) {
      case NotificationType.bookingConfirmed:
      case NotificationType.tripUpdated:
        return NotificationCategory.trips;
      case NotificationType.offerAvailable:
        return NotificationCategory.offers;
      case NotificationType.travelTip:
      case NotificationType.systemNotification:
        return NotificationCategory.system;
    }
  }
}

class TravoraNotification {
  final String id;
  final String title;
  final String sub;
  final String time;
  final NotificationCategory category;
  final NotificationType type;
  final bool isRead;
  final String? payloadId;
  final DateTime? createdAt;

  const TravoraNotification({
    this.id = '',
    required this.title,
    required this.sub,
    required this.time,
    this.category = NotificationCategory.system,
    this.type = NotificationType.systemNotification,
    this.isRead = false,
    this.payloadId,
    this.createdAt,
  });

  String get description => sub;
  String get effectiveId => id.isNotEmpty ? id : '$title|$time';

  TravoraNotification copyWith({
    String? id,
    String? title,
    String? sub,
    String? time,
    NotificationCategory? category,
    NotificationType? type,
    bool? isRead,
    String? payloadId,
    DateTime? createdAt,
  }) {
    return TravoraNotification(
      id: id ?? this.id,
      title: title ?? this.title,
      sub: sub ?? this.sub,
      time: time ?? this.time,
      category: category ?? this.category,
      type: type ?? this.type,
      isRead: isRead ?? this.isRead,
      payloadId: payloadId ?? this.payloadId,
      createdAt: createdAt ?? this.createdAt,
    );
  }
}
