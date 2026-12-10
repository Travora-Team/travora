import 'package:my_app/core/services/travora_api_client.dart';

/// نموذج الريل السياحي الكامل المطابق لبيانات الخادم الخلفي
class ReelItem {
  final String id;
  final String slug;
  final String titleAr;
  final String placeNameAr;
  final String citySlug;
  final String cityNameAr;
  final String categoryAr;
  final String shortInfoAr;
  final String captionAr;
  final String tagsAr;
  final String authorName;
  final String authorHandle;
  final String authorBadge;
  final String videoUrl;
  final String hlsUrl;
  final String thumbnailUrl;
  final String processingStatus;
  final List<String> qualities;
  final int durationSeconds;
  final double rating;
  final int estimatedBudgetEgp;
  final String bestTimeAr;
  int viewsCount;
  int likesCount;
  int savesCount;
  bool isLiked;
  bool isSaved;

  ReelItem({
    required this.id,
    this.slug = '',
    required this.titleAr,
    required this.placeNameAr,
    this.citySlug = '',
    required this.cityNameAr,
    required this.categoryAr,
    this.shortInfoAr = '',
    this.captionAr = '',
    this.tagsAr = '',
    required this.authorName,
    this.authorHandle = '',
    this.authorBadge = '',
    this.videoUrl = '',
    this.hlsUrl = '',
    this.thumbnailUrl = '',
    this.processingStatus = 'ready',
    this.qualities = const [],
    this.durationSeconds = 0,
    this.rating = 4.8,
    this.estimatedBudgetEgp = 0,
    this.bestTimeAr = '',
    this.viewsCount = 0,
    this.likesCount = 0,
    this.savesCount = 0,
    this.isLiked = false,
    this.isSaved = false,
  });

  factory ReelItem.fromJson(Map<String, dynamic> json) {
    final rawQualities = json['qualities_json'];
    final qualities = rawQualities is List
        ? rawQualities.map((e) => e.toString()).toList()
        : const <String>[];

    return ReelItem(
      id: (json['id'] ?? '').toString(),
      slug: (json['slug'] ?? '').toString(),
      titleAr: (json['title_ar'] ?? '').toString(),
      placeNameAr: (json['place_name_ar'] ?? json['title_ar'] ?? '').toString(),
      citySlug: (json['city_slug'] ?? '').toString(),
      cityNameAr: (json['city_name_ar'] ?? 'مصر').toString(),
      categoryAr: (json['category_ar'] ?? 'تجربة سياحية').toString(),
      shortInfoAr: (json['short_info_ar'] ?? '').toString(),
      captionAr: (json['caption_ar'] ?? '').toString(),
      tagsAr: (json['tags_ar'] ?? '').toString(),
      authorName: (json['author_name'] ?? 'شريك Travora').toString(),
      authorHandle: (json['author_handle'] ?? '').toString(),
      authorBadge: (json['author_badge'] ?? '').toString(),
      videoUrl: (json['video_url'] ?? '').toString(),
      hlsUrl: (json['hls_url'] ?? '').toString(),
      thumbnailUrl: (json['thumbnail_url'] ?? '').toString(),
      processingStatus: (json['processing_status'] ?? 'ready').toString(),
      qualities: qualities,
      durationSeconds: (json['duration_seconds'] as num?)?.toInt() ?? 0,
      rating: (json['rating'] as num?)?.toDouble() ?? 4.8,
      estimatedBudgetEgp: (json['estimated_budget_egp'] as num?)?.toInt() ?? 0,
      bestTimeAr: (json['best_time_ar'] ?? '').toString(),
      viewsCount: (json['views_count'] as num?)?.toInt() ?? 0,
      likesCount: (json['likes_count'] as num?)?.toInt() ?? 0,
      savesCount: (json['saves_count'] as num?)?.toInt() ?? 0,
      isLiked: json['isLiked'] == true,
      isSaved: json['isSaved'] == true,
    );
  }

  String _resolveUrl(String raw) {
    final trimmed = raw.trim();
    if (trimmed.isEmpty) return '';
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return trimmed;
    }
    if (trimmed.startsWith('/')) {
      return '${TravoraApiClient.baseUrl}$trimmed';
    }
    return trimmed;
  }

  String get resolvedHlsUrl => _resolveUrl(hlsUrl);
  String get resolvedStreamUrl => _resolveUrl(videoUrl);
  String get resolvedThumbnailUrl => _resolveUrl(thumbnailUrl);

  /// الرابط الأساسي للتشغيل (يفضّل HLS التكيفي ثم بث MP4 Range)
  String get primaryPlaybackUrl =>
      resolvedHlsUrl.isNotEmpty ? resolvedHlsUrl : resolvedStreamUrl;

  /// رابط احتياطي في حال تعذر تشغيل HLS
  String get fallbackPlaybackUrl =>
      resolvedHlsUrl.isNotEmpty ? resolvedStreamUrl : '';

  bool get hasHdQuality =>
      qualities.any((q) => q.contains('720') || q.contains('1080'));

  List<String> get parsedTags {
    if (tagsAr.trim().isEmpty) return const [];
    return tagsAr
        .split(RegExp(r'[•,،|]'))
        .map((e) => e.trim())
        .where((e) => e.isNotEmpty)
        .take(4)
        .toList();
  }

  void mergeCountsFrom(ReelItem fresh) {
    viewsCount = fresh.viewsCount;
    likesCount = fresh.likesCount;
    savesCount = fresh.savesCount;
    isLiked = fresh.isLiked;
    isSaved = fresh.isSaved;
  }
}

/// صفحة من خلاصة الريلز مع دعم التحميل اللانهائي (Infinite Pagination)
class ReelsFeedPage {
  final List<ReelItem> reels;
  final bool hasMore;
  final int nextOffset;

  const ReelsFeedPage({
    required this.reels,
    required this.hasMore,
    required this.nextOffset,
  });
}

/// حدث تفاعل مجمّع لإرساله إلى `/api/reels/interactions/batch`
class ReelTelemetryEvent {
  final String reelId;
  final String action;
  final int watchSeconds;

  const ReelTelemetryEvent({
    required this.reelId,
    required this.action,
    this.watchSeconds = 0,
  });

  Map<String, dynamic> toJson() => {
        'reelId': reelId,
        'action': action,
        'watchSeconds': watchSeconds,
      };
}

/// خطة الرحلة الذكية المبنية فورياً من الريل (TF-IDF Cosine Similarity)
class ReelTripPlan {
  final int days;
  final String sourcePlaceAr;
  final String sourceCityAr;
  final String summaryAr;
  final List<String> extractedKeywords;
  final Map<String, Map<String, dynamic>> recommendedServices;
  final List<ReelItineraryDay> itineraryDays;
  final int totalEstimatedEgp;
  final Map<String, dynamic> rawPlanJson;

  const ReelTripPlan({
    required this.days,
    required this.sourcePlaceAr,
    required this.sourceCityAr,
    required this.summaryAr,
    required this.extractedKeywords,
    required this.recommendedServices,
    required this.itineraryDays,
    required this.totalEstimatedEgp,
    required this.rawPlanJson,
  });

  factory ReelTripPlan.fromJson(Map<String, dynamic> json) {
    final sourceReel = (json['sourceReel'] is Map<String, dynamic>)
        ? json['sourceReel'] as Map<String, dynamic>
        : const <String, dynamic>{};
    final explanation = (json['tfidfExplanation'] is Map<String, dynamic>)
        ? json['tfidfExplanation'] as Map<String, dynamic>
        : const <String, dynamic>{};
    final budget = (json['budgetBreakdown'] is Map<String, dynamic>)
        ? json['budgetBreakdown'] as Map<String, dynamic>
        : const <String, dynamic>{};

    final servicesMap = <String, Map<String, dynamic>>{};
    final rawServices = json['recommendedServices'];
    if (rawServices is Map) {
      for (final entry in rawServices.entries) {
        if (entry.value is Map<String, dynamic>) {
          servicesMap[entry.key.toString()] =
              entry.value as Map<String, dynamic>;
        }
      }
    }

    final keywords = (explanation['extractedKeywords'] is List)
        ? (explanation['extractedKeywords'] as List)
            .map((e) => e.toString())
            .toList()
        : const <String>[];

    final daysList = (json['itineraryDays'] is List)
        ? (json['itineraryDays'] as List)
            .whereType<Map<String, dynamic>>()
            .map(ReelItineraryDay.fromJson)
            .toList()
        : const <ReelItineraryDay>[];

    return ReelTripPlan(
      days: (json['days'] as num?)?.toInt() ?? 3,
      sourcePlaceAr: (sourceReel['place_name_ar'] ?? 'مصر').toString(),
      sourceCityAr: (sourceReel['city_name_ar'] ?? 'القاهرة').toString(),
      summaryAr: (explanation['summaryAr'] ?? '').toString(),
      extractedKeywords: keywords,
      recommendedServices: servicesMap,
      itineraryDays: daysList,
      totalEstimatedEgp: (budget['totalEstimatedEgp'] as num?)?.toInt() ?? 0,
      rawPlanJson: json,
    );
  }
}

class ReelItineraryDay {
  final int dayNumber;
  final String titleAr;
  final List<ReelItinerarySlot> slots;

  const ReelItineraryDay({
    required this.dayNumber,
    required this.titleAr,
    required this.slots,
  });

  factory ReelItineraryDay.fromJson(Map<String, dynamic> json) {
    final rawSlots = json['slots'];
    final slots = rawSlots is List
        ? rawSlots
            .whereType<Map<String, dynamic>>()
            .map(ReelItinerarySlot.fromJson)
            .toList()
        : const <ReelItinerarySlot>[];
    return ReelItineraryDay(
      dayNumber: (json['dayNumber'] as num?)?.toInt() ?? 1,
      titleAr: (json['titleAr'] ?? 'يوم سياحي').toString(),
      slots: slots,
    );
  }
}

class ReelItinerarySlot {
  final String time;
  final String title;
  final String type;

  const ReelItinerarySlot({
    required this.time,
    required this.title,
    required this.type,
  });

  factory ReelItinerarySlot.fromJson(Map<String, dynamic> json) {
    return ReelItinerarySlot(
      time: (json['time'] ?? '').toString(),
      title: (json['title'] ?? '').toString(),
      type: (json['type'] ?? '').toString(),
    );
  }
}
