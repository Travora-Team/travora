import 'package:my_app/core/services/travora_api_client.dart';
import 'package:my_app/features/reels/models/reel_models.dart';

/// خدمة الريلز المتكاملة المرتبطة بنقاط نهاية `/api/reels/*` و`/api/traveler/plans`
class ReelsService {
  ReelsService._();

  static Future<ReelsFeedPage> fetchFeed({
    String? focusReelId,
    int limit = 20,
    int offset = 0,
  }) async {
    final visitorId = await TravoraApiClient.getVisitorId();
    final params = <String, String>{
      'visitorId': visitorId,
      'limit': '$limit',
      'offset': '$offset',
    };
    if (focusReelId != null && focusReelId.trim().isNotEmpty) {
      params['focusReelId'] = focusReelId.trim();
    }

    final query = Uri(queryParameters: params).query;
    final res = await TravoraApiClient.get('/api/reels/feed?$query');
    final data = res['data'];
    if (data is! Map<String, dynamic>) {
      return const ReelsFeedPage(reels: [], hasMore: false, nextOffset: 0);
    }

    final rawList = data['reels'];
    final reels = rawList is List
        ? rawList
            .whereType<Map<String, dynamic>>()
            .map(ReelItem.fromJson)
            .toList()
        : <ReelItem>[];

    final hasMore = data['hasMore'] == true;
    final nextOffset =
        (data['nextOffset'] as num?)?.toInt() ?? (offset + reels.length);

    return ReelsFeedPage(
      reels: reels,
      hasMore: hasMore,
      nextOffset: nextOffset,
    );
  }

  static Future<void> recordInteraction({
    required String reelId,
    required String action,
    int watchSeconds = 0,
  }) async {
    final visitorId = await TravoraApiClient.getVisitorId();
    await TravoraApiClient.post(
        '/api/reels/${Uri.encodeComponent(reelId)}/interact', {
      'visitorId': visitorId,
      'action': action,
      'watchSeconds': watchSeconds,
    });
  }

  /// إرسال دفعة تفاعلات المشاهدة إلى محرك التوصية (Batched Telemetry)
  static Future<List<ReelItem>> flushInteractionsBatch(
    List<ReelTelemetryEvent> events,
  ) async {
    if (events.isEmpty) return const [];
    final visitorId = await TravoraApiClient.getVisitorId();
    final res = await TravoraApiClient.post('/api/reels/interactions/batch', {
      'visitorId': visitorId,
      'events': events.map((e) => e.toJson()).toList(),
    });
    final data = res['data'];
    if (data is Map<String, dynamic> && data['reels'] is List) {
      return (data['reels'] as List)
          .whereType<Map<String, dynamic>>()
          .map(ReelItem.fromJson)
          .toList();
    }
    return const [];
  }

  /// بناء خطة رحلة ذكية فورياً من الريل (TF-IDF Cosine Similarity)
  static Future<ReelTripPlan> buildTripPlan({
    required String reelId,
    int days = 3,
  }) async {
    final visitorId = await TravoraApiClient.getVisitorId();
    final res = await TravoraApiClient.post(
      '/api/reels/${Uri.encodeComponent(reelId)}/build-plan',
      {
        'visitorId': visitorId,
        'days': days,
      },
    );
    final data = res['data'];
    if (data is Map<String, dynamic> && data['plan'] is Map<String, dynamic>) {
      return ReelTripPlan.fromJson(data['plan'] as Map<String, dynamic>);
    }
    throw const TravoraApiException('تعذر بناء خطة الرحلة من هذا الريل.');
  }

  /// حفظ الخطة الذكية في "رحلاتي" (`POST /api/traveler/plans`)
  static Future<void> saveTripPlan(ReelTripPlan plan) async {
    final visitorId = await TravoraApiClient.getVisitorId();
    await TravoraApiClient.post('/api/traveler/plans', {
      'visitorId': visitorId,
      'titleAr': 'خطة ذكية إلى ${plan.sourcePlaceAr}',
      'cityNameAr': plan.sourceCityAr,
      'days': plan.days,
      'totalEstimatedEgp': plan.totalEstimatedEgp,
      'sourceType': 'reel_tfidf',
      'planJson': plan.rawPlanJson,
    });
  }
}
