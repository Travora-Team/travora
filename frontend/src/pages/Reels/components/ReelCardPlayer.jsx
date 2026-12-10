import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { CachedHlsLoader, reelsBufferManager } from '../engine/reelsBufferManager';
import { resolveReelMedia } from '../models/reelsModel';

export function ReelCardPlayer({
  reel,
  nextReel,
  nextNextReel,
  isMuted,
  forcePaused = false,
  tabHidden = false,
  onToggleMute,
  onAutoplayMutedFallback,
  onLike,
  onSave,
  onShare,
  onBuildPlan,
  onWatchSignal,
  busyAction,
}) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [autoplayMutedHint, setAutoplayMutedHint] = useState(false);
  const [progress, setProgress] = useState(0);
  const [levels, setLevels] = useState([]);
  const [selectedLevel, setSelectedLevel] = useState(-1);
  const [activeQualityLabel, setActiveQualityLabel] = useState('تلقائي');
  const [qualityMenuOpen, setQualityMenuOpen] = useState(false);

  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const watchedReelsRef = useRef(new Set());
  const watchStartRef = useRef(0);

  // Strict playback guards to prevent paused videos from resuming or ghost audio overlapping
  const userPausedRef = useRef(false);
  const forcePausedRef = useRef(forcePaused);
  const isMutedRef = useRef(isMuted);
  const playTokenRef = useRef(0);
  const onWatchSignalRef = useRef(onWatchSignal);
  const onAutoplayMutedFallbackRef = useRef(onAutoplayMutedFallback);

  useEffect(() => {
    onWatchSignalRef.current = onWatchSignal;
    onAutoplayMutedFallbackRef.current = onAutoplayMutedFallback;
  }, [onWatchSignal, onAutoplayMutedFallback]);

  const hasHls = Boolean(reel?.hls_url);
  const hasDirectVideo = Boolean(reel?.video_url);
  const hasVideo = hasHls || hasDirectVideo;

  // Pause & stop network/decoder work when tab is hidden or modal is open
  useEffect(() => {
    forcePausedRef.current = forcePaused || tabHidden;
    const videoEl = videoRef.current;
    if (tabHidden) {
      hlsRef.current?.stopLoad();
    } else {
      hlsRef.current?.startLoad();
    }
    if (!videoEl) return;
    if (forcePaused || tabHidden) {
      videoEl.pause();
    } else if (!userPausedRef.current) {
      videoEl.play().catch(() => {});
    }
  }, [forcePaused, tabHidden]);

  // Sync mute state ONLY (never force-play a paused video!)
  useEffect(() => {
    isMutedRef.current = isMuted;
    const videoEl = videoRef.current;
    if (videoEl) {
      videoEl.muted = Boolean(isMuted);
    }
  }, [isMuted]);

  // Strict single-player lifecycle with deterministic hard teardown
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !hasVideo) return undefined;

    const currentToken = ++playTokenRef.current;
    userPausedRef.current = false;
    watchStartRef.current = Date.now();
    let hls = null;

    const safeAutoPlay = () => {
      if (currentToken !== playTokenRef.current) return;
      if (userPausedRef.current || forcePausedRef.current) {
        videoEl.pause();
        return;
      }
      videoEl.muted = Boolean(isMutedRef.current);
      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (currentToken !== playTokenRef.current || userPausedRef.current || forcePausedRef.current) return;
          // Autoplay with sound blocked by browser before first interaction -> fallback to muted + hint
          videoEl.muted = true;
          setAutoplayMutedHint(true);
          onAutoplayMutedFallbackRef.current?.();
          videoEl.play().catch(() => {});
        });
      }
    };

    if (hasHls && Hls.isSupported()) {
      hls = new Hls({
        loader: CachedHlsLoader,
        enableWorker: true,
        lowLatencyMode: false,
        startLevel: -1,
        backBufferLength: 6,
        maxBufferLength: 10,
        maxMaxBufferLength: 16,
        maxBufferSize: 15 * 1000 * 1000, // 15 MB hard SourceBuffer cap
      });
      hlsRef.current = hls;
      hls.loadSource(reel.hls_url);
      hls.attachMedia(videoEl);

      hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
        if (currentToken !== playTokenRef.current) return;
        const parsed = (data.levels || []).map((lvl, idx) => ({
          index: idx,
          height: lvl.height || 0,
          label: lvl.height ? `${lvl.height}p` : `جودة ${idx + 1}`,
        }));
        setLevels(parsed);
        safeAutoPlay();
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_, data) => {
        if (currentToken !== playTokenRef.current) return;
        const lvl = hls.levels?.[data.level];
        if (lvl?.height) {
          setActiveQualityLabel(hls.autoLevelEnabled ? `تلقائي (${lvl.height}p)` : `${lvl.height}p`);
        }
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (currentToken !== playTokenRef.current) return;
        if (data.fatal && hasDirectVideo) {
          hls.destroy();
          hlsRef.current = null;
          videoEl.src = reel.video_url;
          safeAutoPlay();
        }
      });
    } else if (hasHls && videoEl.canPlayType('application/vnd.apple.mpegurl')) {
      videoEl.src = reel.hls_url;
      safeAutoPlay();
    } else if (hasDirectVideo) {
      videoEl.src = reel.video_url;
      safeAutoPlay();
    }

    // Hard teardown: prevents ANY audio/video leak across thousands of rapid swipes
    return () => {
      playTokenRef.current += 1;
      const elapsedSec = Math.round((Date.now() - watchStartRef.current) / 1000);
      if (reel?.id && elapsedSec >= 2) {
        onWatchSignalRef.current?.(reel.id, elapsedSec);
      }
      try {
        videoEl.pause();
        videoEl.muted = true;
      } catch {
        // ignore
      }
      if (hls) {
        try {
          hls.stopLoad();
          hls.detachMedia();
          hls.destroy();
        } catch {
          // ignore
        }
        hlsRef.current = null;
      }
      try {
        videoEl.removeAttribute('src');
        videoEl.load();
      } catch {
        // ignore
      }
    };
  }, [reel?.id, reel?.hls_url, reel?.video_url, hasHls, hasDirectVideo, hasVideo]);

  // Preload first >= 5 seconds of NEXT TWO videos (i+1 and i+2) & evict older RAM buffers
  useEffect(() => {
    if (!reel?.id || tabHidden) return;
    reelsBufferManager.syncLookaheadWindow(reel, nextReel, nextNextReel);
  }, [reel, nextReel, nextNextReel, tabHidden]);

  // Fallback playback timer for cover-only reels
  useEffect(() => {
    if (hasVideo) return undefined;
    const durationMs = Math.max(12, Number(reel?.duration_seconds) || 18) * 1000;
    let elapsed = 0;
    const stepMs = 150;

    const timer = window.setInterval(() => {
      if (!isPlaying || forcePausedRef.current || !reel?.id) return;
      elapsed += stepMs;
      setProgress(Math.min(100, (elapsed / durationMs) * 100));

      if (elapsed >= 4000 && !watchedReelsRef.current.has(reel.id)) {
        watchedReelsRef.current.add(reel.id);
        onWatchSignalRef.current?.(reel.id, 6);
      }

      if (elapsed >= durationMs) {
        elapsed = 0;
        setProgress(0);
      }
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [hasVideo, reel?.id, reel?.duration_seconds, isPlaying]);

  const togglePlayPause = () => {
    const videoEl = videoRef.current;
    if (hasVideo && videoEl) {
      if (!videoEl.paused) {
        userPausedRef.current = true;
        videoEl.pause();
        setIsPlaying(false);
      } else {
        userPausedRef.current = false;
        videoEl.muted = Boolean(isMutedRef.current);
        videoEl.play().catch(() => {});
        setIsPlaying(true);
      }
      return;
    }

    setIsPlaying((prev) => {
      userPausedRef.current = prev;
      return !prev;
    });
  };

  // Spacebar toggles play/pause cleanly
  useEffect(() => {
    const onKey = (e) => {
      if (forcePausedRef.current) return;
      if (e.code === 'Space' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        togglePlayPause();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleSeek = (e) => {
    const videoEl = videoRef.current;
    if (!videoEl || !videoEl.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    videoEl.currentTime = ratio * videoEl.duration;
    setProgress(ratio * 100);
  };

  const toggleMute = () => {
    setAutoplayMutedHint(false);
    onToggleMute?.();
  };

  const selectQuality = (levelIndex) => {
    setSelectedLevel(levelIndex);
    setQualityMenuOpen(false);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIndex;
      if (levelIndex === -1) {
        setActiveQualityLabel('تلقائي');
      } else {
        const lvl = levels.find((l) => l.index === levelIndex);
        if (lvl) setActiveQualityLabel(lvl.label);
      }
    }
  };

  if (!reel) return null;

  const posterSrc = reel.thumbnail_url || resolveReelMedia(reel.media_key);

  return (
    <div className="relative h-full w-full overflow-hidden sm:rounded-[28px] bg-black shadow-[0_24px_70px_rgba(0,0,0,0.65)] ring-1 ring-white/10">
      {/* Media Viewport */}
      {hasVideo ? (
        <video
          ref={videoRef}
          poster={posterSrc}
          playsInline
          loop
          muted={isMuted}
          onClick={togglePlayPause}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (v.duration > 0) {
              setProgress(Math.min(100, (v.currentTime / v.duration) * 100));
              if (v.currentTime >= 3 && !watchedReelsRef.current.has(reel.id)) {
                watchedReelsRef.current.add(reel.id);
                onWatchSignal?.(reel.id, Math.round(v.currentTime));
              }
            }
          }}
          className="h-full w-full cursor-pointer object-cover"
        />
      ) : (
        <img
          src={posterSrc}
          alt={reel.title_ar}
          onClick={togglePlayPause}
          className={`h-full w-full cursor-pointer object-cover transition-transform duration-[10000ms] ease-linear ${
            isPlaying ? 'scale-110' : 'scale-100'
          }`}
        />
      )}

      {/* Subtle TikTok Top & Bottom Gradients */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-transparent via-60% to-black/85" />

      {/* Unmute prompt only if browser policy forced muted autoplay */}
      {hasVideo && isMuted && autoplayMutedHint && (
        <button
          type="button"
          onClick={toggleMute}
          className="absolute top-16 left-1/2 z-30 -translate-x-1/2 flex items-center gap-1.5 rounded-full bg-black/70 border border-white/25 px-3.5 py-1.5 text-xs font-black text-white shadow-lg backdrop-blur-md hover:bg-black/85 cursor-pointer"
        >
          <span>🔊</span>
          <span>اضغط لتشغيل الصوت</span>
        </button>
      )}

      {/* Center Play Indicator when paused */}
      {!isPlaying && (
        <button
          type="button"
          onClick={togglePlayPause}
          aria-label="تشغيل"
          className="absolute left-1/2 top-1/2 z-20 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-2xl text-white backdrop-blur-md transition hover:scale-105 cursor-pointer"
        >
          ▶
        </button>
      )}

      {/* TikTok-Style Vertical Floating Action Rail (Left side in RTL) */}
      <div className="absolute left-3.5 bottom-24 z-20 flex flex-col items-center gap-4">
        <div className="relative mb-1">
          <div className="flex size-11 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-[#00C4FF] to-[#007BFF] text-sm font-black text-white shadow-lg">
            {reel.author_name?.charAt(0) || 'ت'}
          </div>
          <span className="absolute -bottom-1.5 left-1/2 flex size-5 -translate-x-1/2 items-center justify-center rounded-full bg-[#FE2C55] text-[10px] font-black text-white shadow">
            ✓
          </span>
        </div>

        <button
          type="button"
          disabled={busyAction}
          onClick={() => onLike(reel.id)}
          className="group flex flex-col items-center gap-1 cursor-pointer"
        >
          <span
            className={`flex size-11 items-center justify-center rounded-full bg-black/35 text-xl backdrop-blur-md transition group-hover:scale-110 ${
              reel.isLiked ? 'text-[#FE2C55]' : 'text-white'
            }`}
          >
            {reel.isLiked ? '❤️' : '🤍'}
          </span>
          <span className="text-[11px] font-extrabold text-white drop-shadow">
            {reel.likes_count || 0}
          </span>
        </button>

        <button
          type="button"
          disabled={busyAction}
          onClick={() => onSave(reel.id)}
          aria-label={reel.isSaved ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
          title={reel.isSaved ? 'محفوظ في المفضلة' : 'حفظ في المفضلة'}
          className="group flex flex-col items-center gap-1 cursor-pointer"
        >
          <span
            className={`flex size-11 items-center justify-center rounded-full backdrop-blur-md transition group-hover:scale-110 ${
              reel.isSaved
                ? 'bg-[#FFD600]/25 text-[#FFD600] ring-2 ring-[#FFD600]'
                : 'bg-black/35 text-white hover:bg-black/55'
            }`}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill={reel.isSaved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
            </svg>
          </span>
          <span className="text-[11px] font-extrabold text-white drop-shadow">
            {reel.isSaved ? 'في المفضلة' : 'المفضلة'}
            {Number(reel.saves_count || 0) > 0 ? ` (${reel.saves_count})` : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onShare?.(reel)}
          className="group flex flex-col items-center gap-1 cursor-pointer"
        >
          <span className="flex size-11 items-center justify-center rounded-full bg-black/35 text-lg text-white backdrop-blur-md transition group-hover:scale-110">
            ↗
          </span>
          <span className="text-[11px] font-extrabold text-white drop-shadow">مشاركة</span>
        </button>

        {hasVideo && (
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
            className="flex size-10 items-center justify-center rounded-full bg-black/35 text-base text-white backdrop-blur-md hover:bg-black/55 cursor-pointer"
          >
            {isMuted ? '🔇' : '🔊'}
          </button>
        )}

        {hasHls && levels.length > 0 && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setQualityMenuOpen((v) => !v)}
              title={`الجودة: ${activeQualityLabel}`}
              className="flex size-10 items-center justify-center rounded-full bg-black/35 text-sm text-white backdrop-blur-md hover:bg-black/55 cursor-pointer"
            >
              ⚙️
            </button>
            {qualityMenuOpen && (
              <div className="absolute left-12 bottom-0 z-30 min-w-[115px] rounded-2xl border border-white/15 bg-black/85 p-1.5 shadow-2xl backdrop-blur-xl">
                <div className="px-2 py-1 text-[10px] font-bold text-white/60">جودة الفيديو</div>
                <button
                  type="button"
                  onClick={() => selectQuality(-1)}
                  className={`block w-full rounded-xl px-2.5 py-1.5 text-right text-[11px] font-extrabold cursor-pointer ${
                    selectedLevel === -1 ? 'bg-[#0099FF] text-white' : 'text-white/85 hover:bg-white/10'
                  }`}
                >
                  تلقائي
                </button>
                {levels.map((lvl) => (
                  <button
                    key={lvl.index}
                    type="button"
                    onClick={() => selectQuality(lvl.index)}
                    className={`block w-full rounded-xl px-2.5 py-1.5 text-right text-[11px] font-extrabold cursor-pointer ${
                      selectedLevel === lvl.index ? 'bg-[#0099FF] text-white' : 'text-white/85 hover:bg-white/10'
                    }`}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* TikTok-Style Bottom Caption Overlay */}
      <div className="absolute inset-x-4 bottom-5 z-20 pl-14 text-white">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-black drop-shadow">{reel.author_name}</span>
          <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold backdrop-blur-md">
            📍 {reel.city_name_ar}
          </span>
          <span className="text-[11px] font-black text-amber-300">
            ★ {Number(reel.rating || 4.8).toFixed(1)}
          </span>
        </div>

        <h2 className="mt-1 text-[15px] font-black leading-snug drop-shadow">
          {reel.place_name_ar || reel.title_ar}
        </h2>
        <p className="mt-1 line-clamp-2 text-xs font-medium text-white/90 leading-relaxed drop-shadow">
          {reel.short_info_ar}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busyAction}
            onClick={() => onBuildPlan(reel.id)}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 py-2 text-xs font-black text-white shadow-lg transition hover:brightness-110 cursor-pointer disabled:opacity-60"
          >
            <span>✨</span>
            <span>خطط رحلتك لهذا المكان</span>
          </button>
          <span className="rounded-full bg-black/40 border border-white/15 px-3 py-1.5 text-[11px] font-extrabold text-white/90 backdrop-blur-md">
            {Number(reel.estimated_budget_egp || 1500).toLocaleString('ar-EG')} ج.م
          </span>
        </div>
      </div>

      {/* Interactive Scrubbable TikTok Progress Bar */}
      <div
        dir="ltr"
        onClick={handleSeek}
        className="absolute inset-x-0 bottom-0 z-30 h-2 cursor-pointer bg-white/20 hover:h-2.5 transition-all"
      >
        <div
          className="h-full bg-white transition-[width] duration-100"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
