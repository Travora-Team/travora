import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'package:my_app/core/core.dart';
import 'package:my_app/features/reels/engine/reels_video_pool.dart';
import 'package:my_app/features/reels/models/reel_models.dart';
import 'package:my_app/features/reels/services/reels_service.dart';
import 'package:my_app/features/reels/widgets/reel_overlay_hud.dart';
import 'package:my_app/features/reels/widgets/reel_trip_plan_sheet.dart';
import 'package:my_app/features/reels/widgets/reel_video_player_card.dart';

/// شاشة الريلز السياحية المتكاملة:
/// - تشغيل فيديو HLS تكيفي مع بديل MP4 وتحميل مسبق للريل التالي
/// - إيقاف تلقائي عند الخلفية + إرسال دفعات التفاعل لمحرك التوصية
/// - تمرير عمودي لانهائي (Infinite Pagination) وتبديل (لك / الرائج)
/// - إعجاب بالضغط المزدوج، حفظ في المفضلة، مشاركة، وبناء خطة رحلة ذكية (TF-IDF)
class ReelsScreen extends StatefulWidget {
  final String? focusReelId;
  final bool enableVideoPlayback;
  final Future<ReelsFeedPage> Function({int offset})? feedLoaderOverride;
  final Future<void> Function(String reelId, String action)?
      interactionOverride;
  final Future<ReelTripPlan> Function(String reelId, int days)?
      planLoaderOverride;

  const ReelsScreen({
    super.key,
    this.focusReelId,
    this.enableVideoPlayback = true,
    this.feedLoaderOverride,
    this.interactionOverride,
    this.planLoaderOverride,
  });

  @override
  State<ReelsScreen> createState() => _ReelsScreenState();
}

class _ReelsScreenState extends State<ReelsScreen> with WidgetsBindingObserver {
  late final ReelsVideoPool _videoPool;
  final PageController _pageController = PageController();
  final List<ReelTelemetryEvent> _telemetryQueue = [];

  Timer? _telemetryTimer;
  DateTime? _activeStartedAt;

  List<ReelItem> _reels = [];
  bool _hasMore = false;
  int _nextOffset = 0;
  bool _loadingMore = false;
  bool _loading = true;
  String? _error;

  int _activeIndex = 0;
  ReelsFeedMode _feedMode = ReelsFeedMode.forYou;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _videoPool = ReelsVideoPool(enabled: widget.enableVideoPlayback)
      ..addListener(_onPoolUpdated);

    _loadInitialFeed();

    if (widget.enableVideoPlayback) {
      _telemetryTimer = Timer.periodic(
        const Duration(seconds: 5),
        (_) => _flushTelemetry(),
      );
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _telemetryTimer?.cancel();
    _recordCurrentWatchEvent();
    _flushTelemetry();
    _videoPool.removeListener(_onPoolUpdated);
    _videoPool.dispose();
    _pageController.dispose();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.paused ||
        state == AppLifecycleState.inactive) {
      _recordCurrentWatchEvent();
      _flushTelemetry();
      _videoPool.pauseAll();
    } else if (state == AppLifecycleState.resumed) {
      _activeStartedAt = DateTime.now();
      _videoPool.resumeActive();
    }
  }

  void _onPoolUpdated() {
    if (mounted) setState(() {});
  }

  List<ReelItem> get _displayedReels {
    if (_feedMode == ReelsFeedMode.trending) {
      final sorted = List<ReelItem>.from(_reels);
      sorted.sort(
        (a, b) => (b.viewsCount + b.likesCount)
            .compareTo(a.viewsCount + a.likesCount),
      );
      return sorted;
    }
    return _reels;
  }

  Future<void> _loadInitialFeed() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final page = widget.feedLoaderOverride != null
          ? await widget.feedLoaderOverride!(offset: 0)
          : await ReelsService.fetchFeed(
              focusReelId: widget.focusReelId,
              limit: 20,
              offset: 0,
            );
      if (!mounted) return;
      setState(() {
        _reels = List<ReelItem>.from(page.reels);
        _hasMore = page.hasMore;
        _nextOffset = page.nextOffset;
        _activeIndex = 0;
        _loading = false;
      });
      _activeStartedAt = DateTime.now();
      _syncVideoWindow();
    } catch (err) {
      if (!mounted) return;
      setState(() {
        _error = err.toString().replaceFirst('Exception: ', '');
        _loading = false;
      });
    }
  }

  Future<void> _loadMoreIfNeeded(int index) async {
    final list = _displayedReels;
    if (!_hasMore || _loadingMore || list.isEmpty) return;
    if (index < list.length - 3) return;

    _loadingMore = true;
    try {
      final page = widget.feedLoaderOverride != null
          ? await widget.feedLoaderOverride!(offset: _nextOffset)
          : await ReelsService.fetchFeed(limit: 20, offset: _nextOffset);
      if (!mounted) return;
      final existingIds = _reels.map((e) => e.id).toSet();
      final fresh =
          page.reels.where((item) => !existingIds.contains(item.id)).toList();
      setState(() {
        _reels.addAll(fresh);
        _hasMore = page.hasMore;
        _nextOffset = page.nextOffset;
      });
    } catch (_) {
      // نتجاهل فشل التحميل اللاحق بهدوء
    } finally {
      _loadingMore = false;
    }
  }

  void _syncVideoWindow() {
    final list = _displayedReels;
    if (list.isEmpty) return;
    final safeIdx = _activeIndex.clamp(0, list.length - 1);
    _videoPool.syncWindow(reels: list, activeIndex: safeIdx);
  }

  void _recordCurrentWatchEvent() {
    final list = _displayedReels;
    if (list.isEmpty || _activeIndex < 0 || _activeIndex >= list.length) return;
    final started = _activeStartedAt;
    if (started == null) return;

    final elapsed = DateTime.now().difference(started).inSeconds;
    if (elapsed <= 0) return;

    final reel = list[_activeIndex];
    final action =
        (reel.durationSeconds > 0 && elapsed >= reel.durationSeconds - 1)
            ? 'complete'
            : 'view';
    _telemetryQueue.add(
      ReelTelemetryEvent(
        reelId: reel.id,
        action: action,
        watchSeconds: elapsed,
      ),
    );
  }

  Future<void> _flushTelemetry() async {
    if (_telemetryQueue.isEmpty || widget.interactionOverride != null) return;
    final batch = List<ReelTelemetryEvent>.from(_telemetryQueue);
    _telemetryQueue.clear();
    try {
      final updated = await ReelsService.flushInteractionsBatch(batch);
      if (!mounted || updated.isEmpty) return;
      final byId = {for (final r in updated) r.id: r};
      setState(() {
        for (final item in _reels) {
          final fresh = byId[item.id];
          if (fresh != null) item.mergeCountsFrom(fresh);
        }
      });
    } catch (_) {
      // non-blocking telemetry
    }
  }

  void _handlePageChanged(int newIndex) {
    _recordCurrentWatchEvent();
    setState(() => _activeIndex = newIndex);
    _activeStartedAt = DateTime.now();
    _syncVideoWindow();
    _loadMoreIfNeeded(newIndex);
  }

  void _switchFeedMode(ReelsFeedMode mode) {
    if (mode == _feedMode) return;
    _recordCurrentWatchEvent();
    setState(() {
      _feedMode = mode;
      _activeIndex = 0;
    });
    if (_pageController.hasClients) {
      _pageController.jumpToPage(0);
    }
    _activeStartedAt = DateTime.now();
    _syncVideoWindow();
  }

  Future<void> _toggleInteraction(
    ReelItem reel,
    String action, {
    bool onlyIfNotLiked = false,
  }) async {
    if (action == 'like' && onlyIfNotLiked && reel.isLiked) return;

    final wasLiked = reel.isLiked;
    final wasSaved = reel.isSaved;
    final prevLikes = reel.likesCount;
    final prevSaves = reel.savesCount;

    setState(() {
      if (action == 'like') {
        reel.isLiked = !reel.isLiked;
        reel.likesCount =
            (reel.likesCount + (reel.isLiked ? 1 : -1)).clamp(0, 999999999);
      } else if (action == 'save') {
        reel.isSaved = !reel.isSaved;
        reel.savesCount =
            (reel.savesCount + (reel.isSaved ? 1 : -1)).clamp(0, 999999999);
      }
    });

    try {
      if (widget.interactionOverride != null) {
        await widget.interactionOverride!(reel.id, action);
      } else {
        await ReelsService.recordInteraction(reelId: reel.id, action: action);
      }
      if (!mounted) return;
      if (action == 'save') {
        ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..showSnackBar(
            SnackBar(
              behavior: SnackBarBehavior.floating,
              content: Text(
                reel.isSaved
                    ? 'تم حفظ «${reel.placeNameAr}» في المفضلة ✓'
                    : 'تمت الإزالة من المفضلة',
                textDirection: TextDirection.rtl,
              ),
              duration: const Duration(seconds: 2),
            ),
          );
      }
    } catch (_) {
      if (!mounted) return;
      setState(() {
        reel.isLiked = wasLiked;
        reel.isSaved = wasSaved;
        reel.likesCount = prevLikes;
        reel.savesCount = prevSaves;
      });
    }
  }

  Future<void> _shareReel(ReelItem reel) async {
    final shareUrl = '${TravoraApiClient.baseUrl}/reels?v=${reel.id}';
    await Clipboard.setData(ClipboardData(text: shareUrl));
    if (widget.interactionOverride != null) {
      await widget.interactionOverride!(reel.id, 'share');
    } else {
      ReelsService.recordInteraction(reelId: reel.id, action: 'share')
          .catchError((_) {});
    }
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        const SnackBar(
          behavior: SnackBarBehavior.floating,
          content: Text(
            'تم نسخ رابط الريل لمشاركته ✓',
            textDirection: TextDirection.rtl,
          ),
          duration: Duration(seconds: 2),
        ),
      );
  }

  Future<void> _openTripPlanSheet(ReelItem reel) async {
    await _videoPool.pauseAll();
    if (!mounted) return;
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => ReelTripPlanSheet(
        reel: reel,
        planLoaderOverride: widget.planLoaderOverride,
      ),
    );
    if (mounted) {
      _videoPool.resumeActive();
    }
  }

  Future<void> _openDetailsSheet(ReelItem reel) async {
    await _videoPool.pauseAll();
    if (!mounted) return;
    await showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (_) => ReelDetailsSheet(
        reel: reel,
        onBuildPlan: () => _openTripPlanSheet(reel),
      ),
    );
    if (mounted) {
      _videoPool.resumeActive();
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Scaffold(
        backgroundColor: Color(0xFF050B18),
        body: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              CircularProgressIndicator(color: Color(0xFF00B9EA)),
              SizedBox(height: 14),
              Text(
                'جاري تجهيز الريلز السياحية...',
                style: TextStyle(
                  color: Colors.white70,
                  fontSize: 13.5,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
        ),
      );
    }

    final reels = _displayedReels;
    if (_error != null || reels.isEmpty) {
      return Directionality(
        textDirection: TextDirection.rtl,
        child: Scaffold(
          backgroundColor: const Color(0xFF050B18),
          body: Center(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(
                    Icons.play_circle_outline_rounded,
                    size: 62,
                    color: Color(0xFF00B9EA),
                  ),
                  const SizedBox(height: 12),
                  Text(
                    _error ?? 'لا توجد ريلز سياحية متاحة حالياً',
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 15.5,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 16),
                  ElevatedButton.icon(
                    key: const ValueKey('reels_retry_button'),
                    onPressed: _loadInitialFeed,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF0878E8),
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(20),
                      ),
                    ),
                    icon: const Icon(Icons.refresh_rounded, size: 18),
                    label: const Text('إعادة المحاولة'),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    }

    final currentReel = reels[_activeIndex.clamp(0, reels.length - 1)];

    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        backgroundColor: const Color(0xFF050B18),
        body: Stack(
          fit: StackFit.expand,
          children: [
            // 1. خلاصة الفيديو العمودية التفاعلية
            PageView.builder(
              controller: _pageController,
              scrollDirection: Axis.vertical,
              physics: const BouncingScrollPhysics(),
              onPageChanged: _handlePageChanged,
              itemCount: reels.length,
              itemBuilder: (context, index) {
                final reel = reels[index];
                return Stack(
                  fit: StackFit.expand,
                  children: [
                    ReelVideoPlayerCard(
                      reel: reel,
                      controller: _videoPool.controllerFor(reel.id),
                      isActive: index == _activeIndex,
                      onTogglePlayPause: () =>
                          _videoPool.togglePlayPause(reel.id),
                      onDoubleTapLike: () => _toggleInteraction(
                        reel,
                        'like',
                        onlyIfNotLiked: true,
                      ),
                    ),
                    ReelOverlayHud(
                      reel: reel,
                      onLike: () => _toggleInteraction(reel, 'like'),
                      onSave: () => _toggleInteraction(reel, 'save'),
                      onBuildPlan: () => _openTripPlanSheet(reel),
                      onShare: () => _shareReel(reel),
                      onShowDetails: () => _openDetailsSheet(reel),
                    ),
                  ],
                );
              },
            ),

            // 2. الشريط العلوي العائم (Travora Reels + لك / الرائج + الصوت)
            Positioned(
              top: 0,
              left: 0,
              right: 0,
              child: ReelsTopBar(
                feedMode: _feedMode,
                isMuted: _videoPool.isMuted,
                hasHdQuality: currentReel.hasHdQuality,
                onModeChanged: _switchFeedMode,
                onToggleMute: _videoPool.toggleMute,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
