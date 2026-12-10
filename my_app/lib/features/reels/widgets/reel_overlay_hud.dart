import 'package:flutter/material.dart';
import 'package:my_app/features/reels/models/reel_models.dart';

enum ReelsFeedMode { forYou, trending }

/// الشريط العلوي العائم فوق الريلز (تبديل لك / الرائج + الصوت + جودة البث)
class ReelsTopBar extends StatelessWidget {
  final ReelsFeedMode feedMode;
  final bool isMuted;
  final bool hasHdQuality;
  final ValueChanged<ReelsFeedMode> onModeChanged;
  final VoidCallback onToggleMute;

  const ReelsTopBar({
    super.key,
    required this.feedMode,
    required this.isMuted,
    required this.hasHdQuality,
    required this.onModeChanged,
    required this.onToggleMute,
  });

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      bottom: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(14, 10, 14, 8),
        child: Row(
          children: [
            // شارة Travora Reels
            Flexible(
              child: FittedBox(
                fit: BoxFit.scaleDown,
                alignment: AlignmentDirectional.centerStart,
                child: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                  decoration: BoxDecoration(
                    color: Colors.black.withValues(alpha: 0.34),
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(
                      color: Colors.white.withValues(alpha: 0.18),
                    ),
                  ),
                  child: const Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        Icons.play_circle_filled_rounded,
                        color: Color(0xFF00B9EA),
                        size: 16,
                      ),
                      SizedBox(width: 5),
                      Text(
                        'Travora Reels',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 12,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.2,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),

            const SizedBox(width: 8),

            // مبدل الخلاصة: لك | الرائج
            Container(
              padding: const EdgeInsets.all(3),
              decoration: BoxDecoration(
                color: Colors.black.withValues(alpha: 0.38),
                borderRadius: BorderRadius.circular(22),
                border: Border.all(
                  color: Colors.white.withValues(alpha: 0.16),
                ),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  _ModeTab(
                    key: const ValueKey('reels_mode_forYou'),
                    label: 'لك',
                    selected: feedMode == ReelsFeedMode.forYou,
                    onTap: () => onModeChanged(ReelsFeedMode.forYou),
                  ),
                  _ModeTab(
                    key: const ValueKey('reels_mode_trending'),
                    label: 'الرائج',
                    selected: feedMode == ReelsFeedMode.trending,
                    onTap: () => onModeChanged(ReelsFeedMode.trending),
                  ),
                ],
              ),
            ),

            const SizedBox(width: 8),

            // زر كتم/تفعيل الصوت
            Tooltip(
              message: isMuted ? 'تشغيل الصوت' : 'كتم الصوت',
              child: Material(
                color: Colors.black.withValues(alpha: 0.38),
                shape: const CircleBorder(),
                child: InkWell(
                  key: const ValueKey('reels_mute_button'),
                  onTap: onToggleMute,
                  customBorder: const CircleBorder(),
                  child: Container(
                    width: 36,
                    height: 36,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(
                        color: Colors.white.withValues(alpha: 0.18),
                      ),
                    ),
                    child: Icon(
                      isMuted
                          ? Icons.volume_off_rounded
                          : Icons.volume_up_rounded,
                      color: Colors.white,
                      size: 19,
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ModeTab extends StatelessWidget {
  final String label;
  final bool selected;
  final VoidCallback onTap;

  const _ModeTab({
    super.key,
    required this.label,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        decoration: BoxDecoration(
          gradient: selected
              ? const LinearGradient(
                  colors: [Color(0xFF00B9EA), Color(0xFF0878E8)],
                )
              : null,
          borderRadius: BorderRadius.circular(18),
        ),
        child: Text(
          label,
          style: TextStyle(
            color: selected ? Colors.white : Colors.white70,
            fontSize: 12,
            fontWeight: selected ? FontWeight.w900 : FontWeight.w700,
          ),
        ),
      ),
    );
  }
}

/// طبقة التفاعل والمعلومات فوق الفيديو (أزرار التفاعل الجانبية + بطاقة الوجهة + زر بناء الخطة الذكية)
class ReelOverlayHud extends StatelessWidget {
  final ReelItem reel;
  final VoidCallback onLike;
  final VoidCallback onSave;
  final VoidCallback onBuildPlan;
  final VoidCallback onShare;
  final VoidCallback onShowDetails;

  const ReelOverlayHud({
    super.key,
    required this.reel,
    required this.onLike,
    required this.onSave,
    required this.onBuildPlan,
    required this.onShare,
    required this.onShowDetails,
  });

  String _formatCount(int n) {
    if (n >= 1000000) return '${(n / 1000000).toStringAsFixed(1)}M';
    if (n >= 1000) return '${(n / 1000).toStringAsFixed(1)}K';
    return '$n';
  }

  @override
  Widget build(BuildContext context) {
    final tags = reel.parsedTags;

    return Stack(
      children: [
        // 1. عمود أزرار التفاعل (يسار الشاشة في RTL)
        Positioned(
          left: 12,
          bottom: 24,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              _ReelRailButton(
                key: ValueKey('reel_like_${reel.id}'),
                icon: reel.isLiked
                    ? Icons.favorite_rounded
                    : Icons.favorite_border_rounded,
                color: reel.isLiked ? const Color(0xFFFE2C55) : Colors.white,
                label: _formatCount(reel.likesCount),
                onTap: onLike,
              ),
              const SizedBox(height: 14),
              _ReelRailButton(
                key: ValueKey('reel_save_${reel.id}'),
                icon: reel.isSaved
                    ? Icons.bookmark_rounded
                    : Icons.bookmark_border_rounded,
                color: reel.isSaved ? const Color(0xFFFFD600) : Colors.white,
                label: _formatCount(reel.savesCount),
                onTap: onSave,
              ),
              const SizedBox(height: 14),
              _ReelRailButton(
                key: ValueKey('reel_plan_btn_${reel.id}'),
                icon: Icons.auto_awesome_rounded,
                color: Colors.white,
                gradientBg: const LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [Color(0xFF00B9EA), Color(0xFF0878E8)],
                ),
                label: 'خطط',
                onTap: onBuildPlan,
              ),
              const SizedBox(height: 14),
              _ReelRailButton(
                key: ValueKey('reel_share_${reel.id}'),
                icon: Icons.share_rounded,
                color: Colors.white,
                label: 'مشاركة',
                onTap: onShare,
              ),
              const SizedBox(height: 14),
              _ReelRailButton(
                key: ValueKey('reel_info_${reel.id}'),
                icon: Icons.info_outline_rounded,
                color: Colors.white,
                label: 'التفاصيل',
                onTap: onShowDetails,
              ),
            ],
          ),
        ),

        // 2. بطاقة تفاصيل المكان والوجهة (يمين الشاشة في RTL)
        Positioned(
          right: 14,
          left: 80,
          bottom: 22,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              // شارة المدينة والتصنيف + التقييم + جودة HD
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  _GlassChip(
                    icon: Icons.location_on_rounded,
                    iconColor: const Color(0xFF38BDF8),
                    text: '${reel.cityNameAr} • ${reel.categoryAr}',
                  ),
                  _GlassChip(
                    icon: Icons.star_rounded,
                    iconColor: const Color(0xFFFFD600),
                    text: reel.rating.toStringAsFixed(1),
                  ),
                  if (reel.hasHdQuality)
                    const _GlassChip(
                      text: 'HD',
                      textColor: Color(0xFF7DD3FC),
                    ),
                ],
              ),
              const SizedBox(height: 8),

              // اسم المكان
              Text(
                reel.placeNameAr,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 19,
                  fontWeight: FontWeight.w900,
                  height: 1.2,
                  shadows: [
                    Shadow(color: Color(0x99000000), blurRadius: 10),
                  ],
                ),
              ),

              if (reel.shortInfoAr.isNotEmpty) ...[
                const SizedBox(height: 4),
                Text(
                  reel.shortInfoAr,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: Color(0xE6EAF4FF),
                    fontSize: 13,
                    height: 1.38,
                  ),
                ),
              ],

              const SizedBox(height: 6),

              // صاحب المحتوى والشارة المعتمدة
              Row(
                children: [
                  Flexible(
                    child: Text(
                      reel.authorHandle.isNotEmpty
                          ? reel.authorHandle
                          : '@${reel.authorName}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: Color(0xFF7DD3FC),
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                  if (reel.authorBadge.isNotEmpty) ...[
                    const SizedBox(width: 6),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 7,
                        vertical: 2,
                      ),
                      decoration: BoxDecoration(
                        color: const Color(0xFF00B9EA).withValues(alpha: 0.22),
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(
                          color:
                              const Color(0xFF00B9EA).withValues(alpha: 0.45),
                        ),
                      ),
                      child: Text(
                        reel.authorBadge,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ],
              ),

              if (tags.isNotEmpty) ...[
                const SizedBox(height: 6),
                Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  children: tags
                      .map(
                        (tag) => Text(
                          '#$tag',
                          style: const TextStyle(
                            color: Color(0xCCBAE6FD),
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      )
                      .toList(),
                ),
              ],

              const SizedBox(height: 10),

              // زر CTA مباشر لبناء خطة رحلة ذكية من هذا الريل
              Material(
                color: Colors.transparent,
                child: InkWell(
                  key: ValueKey('reel_build_plan_cta_${reel.id}'),
                  onTap: onBuildPlan,
                  borderRadius: BorderRadius.circular(16),
                  child: Ink(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 10,
                    ),
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        begin: Alignment.centerRight,
                        end: Alignment.centerLeft,
                        colors: [Color(0xFF00B9EA), Color(0xFF0878E8)],
                      ),
                      borderRadius: BorderRadius.circular(16),
                      boxShadow: [
                        BoxShadow(
                          color:
                              const Color(0xFF0878E8).withValues(alpha: 0.45),
                          blurRadius: 14,
                          offset: const Offset(0, 5),
                        ),
                      ],
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(
                          Icons.auto_awesome_rounded,
                          color: Colors.white,
                          size: 16,
                        ),
                        const SizedBox(width: 6),
                        const Flexible(
                          child: Text(
                            'ابنِ خطة رحلة ذكية من هذا الريل',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 12.5,
                              fontWeight: FontWeight.w900,
                            ),
                          ),
                        ),
                        if (reel.estimatedBudgetEgp > 0) ...[
                          const SizedBox(width: 8),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 7,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: Colors.white.withValues(alpha: 0.2),
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: Text(
                              '${reel.estimatedBudgetEgp} ج.م',
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 10.5,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _GlassChip extends StatelessWidget {
  final IconData? icon;
  final Color? iconColor;
  final String text;
  final Color textColor;

  const _GlassChip({
    this.icon,
    this.iconColor,
    required this.text,
    this.textColor = Colors.white,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
      decoration: BoxDecoration(
        color: Colors.black.withValues(alpha: 0.36),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: Colors.white.withValues(alpha: 0.16),
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 13, color: iconColor ?? Colors.white),
            const SizedBox(width: 4),
          ],
          Flexible(
            child: Text(
              text,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                color: textColor,
                fontSize: 11,
                fontWeight: FontWeight.w800,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ReelRailButton extends StatelessWidget {
  final IconData icon;
  final Color color;
  final Gradient? gradientBg;
  final String label;
  final VoidCallback onTap;

  const _ReelRailButton({
    super.key,
    required this.icon,
    required this.color,
    this.gradientBg,
    required this.label,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 46,
            height: 46,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              gradient: gradientBg,
              color: gradientBg == null
                  ? Colors.black.withValues(alpha: 0.4)
                  : null,
              border: Border.all(
                color: Colors.white.withValues(alpha: 0.22),
              ),
              boxShadow: const [
                BoxShadow(
                  color: Color(0x44000000),
                  blurRadius: 10,
                  offset: Offset(0, 4),
                ),
              ],
            ),
            child: Icon(icon, color: color, size: 24),
          ),
          const SizedBox(height: 4),
          Text(
            label,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 11,
              fontWeight: FontWeight.w800,
              shadows: [
                Shadow(color: Color(0xAA000000), blurRadius: 6),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
