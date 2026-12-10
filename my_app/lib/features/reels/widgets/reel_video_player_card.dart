import 'package:flutter/material.dart';
import 'package:video_player/video_player.dart';

import 'package:my_app/features/reels/models/reel_models.dart';

/// مشغل بطاقة الريل الكامل:
/// - خلفية Thumbnail فورية لمنع الشاشة السوداء أثناء التحميل
/// - تشغيل فيديو HLS / MP4 بملء الشاشة
/// - ضغطة واحدة للتشغيل/الإيقاف المؤقت مع أيقونة ناعمة
/// - ضغطتان متتاليتان للإعجاب مع تأثير قلب متحرك
/// - شريط تقدم تفاعلي في الأسفل للتحكم في وقت الفيديو
class ReelVideoPlayerCard extends StatefulWidget {
  final ReelItem reel;
  final VideoPlayerController? controller;
  final bool isActive;
  final VoidCallback onTogglePlayPause;
  final VoidCallback onDoubleTapLike;

  const ReelVideoPlayerCard({
    super.key,
    required this.reel,
    required this.controller,
    required this.isActive,
    required this.onTogglePlayPause,
    required this.onDoubleTapLike,
  });

  @override
  State<ReelVideoPlayerCard> createState() => _ReelVideoPlayerCardState();
}

class _ReelVideoPlayerCardState extends State<ReelVideoPlayerCard>
    with SingleTickerProviderStateMixin {
  late final AnimationController _heartAnim;
  Offset? _heartPosition;
  bool _showPlayHint = false;

  @override
  void initState() {
    super.initState();
    _heartAnim = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 680),
    );
  }

  @override
  void dispose() {
    _heartAnim.dispose();
    super.dispose();
  }

  void _handleSingleTap() {
    widget.onTogglePlayPause();
    setState(() => _showPlayHint = true);
    Future.delayed(const Duration(milliseconds: 700), () {
      if (mounted) setState(() => _showPlayHint = false);
    });
  }

  void _handleDoubleTap(TapDownDetails details) {
    widget.onDoubleTapLike();
    setState(() => _heartPosition = details.localPosition);
    _heartAnim.forward(from: 0);
  }

  Widget _buildThumbnail() {
    final thumb = widget.reel.resolvedThumbnailUrl;
    if (thumb.isNotEmpty) {
      return Image.network(
        thumb,
        fit: BoxFit.cover,
        errorBuilder: (_, __, ___) => Image.asset(
          'assets/images/travora_login_hero.webp',
          fit: BoxFit.cover,
        ),
      );
    }
    return Image.asset(
      'assets/images/travora_login_hero.webp',
      fit: BoxFit.cover,
    );
  }

  @override
  Widget build(BuildContext context) {
    final ctrl = widget.controller;
    final isInitialized = ctrl != null && ctrl.value.isInitialized;
    final isPlaying = isInitialized && ctrl.value.isPlaying;
    final isBuffering = isInitialized && ctrl.value.isBuffering;

    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: _handleSingleTap,
      onDoubleTapDown: _handleDoubleTap,
      onDoubleTap: () {},
      child: Stack(
        fit: StackFit.expand,
        children: [
          // 1. صورة مصغرة فورية كخلفية حتى اكتمال تهيئة البث
          _buildThumbnail(),

          // 2. طبقة الفيديو بملء الشاشة مع الحفاظ على النسبة الأصلية
          if (isInitialized)
            FittedBox(
              fit: BoxFit.cover,
              clipBehavior: Clip.hardEdge,
              child: SizedBox(
                width: ctrl.value.size.width > 0 ? ctrl.value.size.width : 720,
                height:
                    ctrl.value.size.height > 0 ? ctrl.value.size.height : 1280,
                child: VideoPlayer(ctrl),
              ),
            ),

          // 3. تدرجات سينمائية علوية وسفلية لضمان وضوح النصوص العربية
          const IgnorePointer(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    Color(0x99050B18),
                    Color(0x18050B18),
                    Color(0x14050B18),
                    Color(0xE0050B18),
                  ],
                  stops: [0.0, 0.24, 0.56, 1.0],
                ),
              ),
            ),
          ),

          // 4. مؤشر التحميل عند البافرينج فقط
          if (isBuffering && widget.isActive)
            const Center(
              child: SizedBox(
                width: 34,
                height: 34,
                child: CircularProgressIndicator(
                  strokeWidth: 2.8,
                  color: Color(0xFF00B9EA),
                ),
              ),
            ),

          // 5. مؤشر التشغيل/الإيقاف المؤقت في المنتصف
          if ((isInitialized && !isPlaying) || _showPlayHint)
            IgnorePointer(
              child: Center(
                child: AnimatedOpacity(
                  duration: const Duration(milliseconds: 180),
                  opacity: (isInitialized && !isPlaying) ? 0.92 : 0.72,
                  child: Container(
                    width: 68,
                    height: 68,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: Colors.black.withValues(alpha: 0.48),
                      border: Border.all(
                        color: Colors.white.withValues(alpha: 0.26),
                      ),
                    ),
                    child: Icon(
                      isPlaying
                          ? Icons.pause_rounded
                          : Icons.play_arrow_rounded,
                      color: Colors.white,
                      size: 38,
                    ),
                  ),
                ),
              ),
            ),

          // 6. تأثير القلب المتحرك عند الضغط المزدوج
          if (_heartPosition != null)
            AnimatedBuilder(
              animation: _heartAnim,
              builder: (_, __) {
                if (_heartAnim.isDismissed || _heartAnim.isCompleted) {
                  return const SizedBox.shrink();
                }
                final t = _heartAnim.value;
                final scale = t < 0.35
                    ? 0.5 + (t / 0.35) * 0.9
                    : 1.4 - ((t - 0.35) / 0.65) * 0.2;
                final opacity = (1.0 - t).clamp(0.0, 1.0);
                return Positioned(
                  left: _heartPosition!.dx - 44,
                  top: _heartPosition!.dy - 44 - (t * 46),
                  child: IgnorePointer(
                    child: Opacity(
                      opacity: opacity,
                      child: Transform.scale(
                        scale: scale,
                        child: const Icon(
                          Icons.favorite_rounded,
                          color: Color(0xFFFE2C55),
                          size: 88,
                          shadows: [
                            Shadow(
                              color: Color(0x66000000),
                              blurRadius: 18,
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                );
              },
            ),

          // 7. شريط تقدم الفيديو التفاعلي في أسفل الشاشة
          if (isInitialized)
            Positioned(
              left: 0,
              right: 0,
              bottom: 0,
              child: VideoProgressIndicator(
                ctrl,
                allowScrubbing: true,
                padding: const EdgeInsets.only(top: 10),
                colors: const VideoProgressColors(
                  playedColor: Color(0xFF00B9EA),
                  bufferedColor: Color(0x55FFFFFF),
                  backgroundColor: Color(0x28FFFFFF),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
