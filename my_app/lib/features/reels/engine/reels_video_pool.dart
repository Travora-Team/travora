import 'package:flutter/foundation.dart';
import 'package:video_player/video_player.dart';

import 'package:my_app/features/reels/models/reel_models.dart';

/// محرك إدارة وتحميل مشغلات الفيديو مسبقاً (Preload + HLS/MP4 Fallback + Memory Pool)
class ReelsVideoPool extends ChangeNotifier {
  final bool enabled;
  final Map<String, VideoPlayerController> _controllers = {};
  final Set<String> _initializing = {};
  final Set<String> _failed = {};

  String? _activeReelId;
  bool _isMuted = false;

  ReelsVideoPool({this.enabled = true});

  bool get isMuted => _isMuted;
  String? get activeReelId => _activeReelId;

  VideoPlayerController? controllerFor(String reelId) => _controllers[reelId];

  bool isFailed(String reelId) => _failed.contains(reelId);

  /// تهيئة الريل النشط + التحميل المسبق للريل التالي والتخلص من البعيدة للحفاظ على الذاكرة
  Future<void> syncWindow({
    required List<ReelItem> reels,
    required int activeIndex,
  }) async {
    if (!enabled || reels.isEmpty) return;
    if (activeIndex < 0 || activeIndex >= reels.length) return;

    final activeReel = reels[activeIndex];
    _activeReelId = activeReel.id;

    // النطاق المسموح بالاحتفاظ به في الذاكرة: [active - 1 .. active + 1]
    final keepIds = <String>{activeReel.id};
    if (activeIndex + 1 < reels.length) {
      keepIds.add(reels[activeIndex + 1].id);
    }
    if (activeIndex - 1 >= 0) {
      keepIds.add(reels[activeIndex - 1].id);
    }

    // التخلص من أي مشغلات خارج النطاق
    final staleIds =
        _controllers.keys.where((id) => !keepIds.contains(id)).toList();
    for (final id in staleIds) {
      final ctrl = _controllers.remove(id);
      await ctrl?.pause();
      await ctrl?.dispose();
    }

    // إيقاف جميع المشغلات غير النشطة
    for (final entry in _controllers.entries) {
      if (entry.key != activeReel.id && entry.value.value.isPlaying) {
        await entry.value.pause();
      }
    }

    // تحميل وتشغيل الريل النشط
    await _ensureInitialized(activeReel, autoPlay: true);

    // تحميل مسبق للريل التالي في الخلفية لانتقال فوري بدون انتظار
    if (activeIndex + 1 < reels.length) {
      _ensureInitialized(reels[activeIndex + 1], autoPlay: false);
    }
  }

  Future<void> _ensureInitialized(
    ReelItem reel, {
    required bool autoPlay,
  }) async {
    if (!enabled) return;
    final existing = _controllers[reel.id];
    if (existing != null) {
      if (existing.value.isInitialized) {
        await existing.setVolume(_isMuted ? 0.0 : 1.0);
        if (autoPlay && _activeReelId == reel.id) {
          await existing.play();
        }
        notifyListeners();
      }
      return;
    }

    if (_initializing.contains(reel.id)) return;
    final primaryUrl = reel.primaryPlaybackUrl;
    if (primaryUrl.isEmpty) return;

    _initializing.add(reel.id);
    _failed.remove(reel.id);

    VideoPlayerController? created;
    try {
      created = await _initControllerWithFallback(reel);
      if (created == null) {
        _failed.add(reel.id);
        return;
      }

      await created.setLooping(true);
      await created.setVolume(_isMuted ? 0.0 : 1.0);
      _controllers[reel.id] = created;

      if (autoPlay && _activeReelId == reel.id) {
        await created.play();
      }
      notifyListeners();
    } catch (_) {
      await created?.dispose();
      _failed.add(reel.id);
      notifyListeners();
    } finally {
      _initializing.remove(reel.id);
    }
  }

  Future<VideoPlayerController?> _initControllerWithFallback(
    ReelItem reel,
  ) async {
    final primary = reel.primaryPlaybackUrl;
    final fallback = reel.fallbackPlaybackUrl;

    final primaryUri = Uri.tryParse(primary);
    if (primaryUri != null) {
      final ctrl = VideoPlayerController.networkUrl(primaryUri);
      try {
        await ctrl.initialize().timeout(const Duration(seconds: 10));
        return ctrl;
      } catch (_) {
        await ctrl.dispose();
      }
    }

    if (fallback.isNotEmpty) {
      final fallbackUri = Uri.tryParse(fallback);
      if (fallbackUri != null) {
        final ctrl = VideoPlayerController.networkUrl(fallbackUri);
        try {
          await ctrl.initialize().timeout(const Duration(seconds: 10));
          return ctrl;
        } catch (_) {
          await ctrl.dispose();
        }
      }
    }

    return null;
  }

  Future<void> toggleMute() async {
    _isMuted = !_isMuted;
    final volume = _isMuted ? 0.0 : 1.0;
    for (final ctrl in _controllers.values) {
      if (ctrl.value.isInitialized) {
        await ctrl.setVolume(volume);
      }
    }
    notifyListeners();
  }

  Future<void> togglePlayPause(String reelId) async {
    final ctrl = _controllers[reelId];
    if (ctrl == null || !ctrl.value.isInitialized) return;
    if (ctrl.value.isPlaying) {
      await ctrl.pause();
    } else {
      await ctrl.play();
    }
    notifyListeners();
  }

  Future<void> pauseAll() async {
    for (final ctrl in _controllers.values) {
      if (ctrl.value.isInitialized && ctrl.value.isPlaying) {
        await ctrl.pause();
      }
    }
    notifyListeners();
  }

  Future<void> resumeActive() async {
    final id = _activeReelId;
    if (id == null) return;
    final ctrl = _controllers[id];
    if (ctrl != null && ctrl.value.isInitialized) {
      await ctrl.setVolume(_isMuted ? 0.0 : 1.0);
      await ctrl.play();
      notifyListeners();
    }
  }

  @override
  void dispose() {
    for (final ctrl in _controllers.values) {
      ctrl.dispose();
    }
    _controllers.clear();
    super.dispose();
  }
}
