import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { TravoraBrandLogo } from '../../../shared/components/TravoraBrandLogo';
import { reelsApi } from '../api/reelsApi';
import { reelsBufferManager } from '../engine/reelsBufferManager';
import { ReelCardPlayer } from '../components/ReelCardPlayer';
import { ReelPlanModal } from '../components/ReelPlanModal';
import { PublishReelModal } from '../components/PublishReelModal';

export default function ReelsScreen() {
  const [searchParams] = useSearchParams();
  const initialFocusId = searchParams.get('v') || searchParams.get('reel') || null;

  const [reels, setReels] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [nextOffset, setNextOffset] = useState(0);
  const loadingMoreRef = useRef(false);

  const [activeIndex, setActiveIndex] = useState(0);
  const [feedMode, setFeedMode] = useState('forYou'); // forYou | trending
  const [isMuted, setIsMuted] = useState(false); // Sound ON by default
  const [tabHidden, setTabHidden] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const batchQueueRef = useRef([]);
  const wheelLockRef = useRef(0);
  const touchStartYRef = useRef(0);

  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [planLoading, setPlanLoading] = useState(false);
  const [planDays, setPlanDays] = useState(3);
  const [planReelId, setPlanReelId] = useState(null);
  const [generatedPlan, setGeneratedPlan] = useState(null);
  const [publishOpen, setPublishOpen] = useState(false);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(''), 2600);
  }, []);

  const mergeReelsMetadata = useCallback((freshReels = []) => {
    if (!freshReels.length) return;
    const byId = new Map(freshReels.map((r) => [r.id, r]));
    setReels((prev) => prev.map((item) => (byId.has(item.id) ? { ...item, ...byId.get(item.id) } : item)));
  }, []);

  const flushTelemetryBatch = useCallback(async () => {
    if (batchQueueRef.current.length === 0) return;
    const toSend = batchQueueRef.current.splice(0, batchQueueRef.current.length);
    try {
      const data = await reelsApi.flushInteractionsBatch(toSend);
      if (data?.reels) mergeReelsMetadata(data.reels);
    } catch {
      // ignore
    }
  }, [mergeReelsMetadata]);

  // Tab visibility auto-pause + periodic telemetry flush + sendBeacon on unload
  useEffect(() => {
    const interval = window.setInterval(() => {
      flushTelemetryBatch();
    }, 4000);

    const handleUnload = () => {
      if (batchQueueRef.current.length > 0) {
        const events = batchQueueRef.current.splice(0, batchQueueRef.current.length);
        reelsApi.sendBeaconBatch(events);
      }
    };

    const handleVisibility = () => {
      const hidden = document.visibilityState === 'hidden';
      setTabHidden(hidden);
      if (hidden) {
        reelsBufferManager.suspend();
        handleUnload();
      } else {
        reelsBufferManager.resume();
      }
    };

    window.addEventListener('beforeunload', handleUnload);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('beforeunload', handleUnload);
      document.removeEventListener('visibilitychange', handleVisibility);
      handleUnload();
      reelsBufferManager.clearAll();
    };
  }, [flushTelemetryBatch]);

  // Initial paginated fetch (with deep-link focusReelId if shared URL /reels?v=...)
  useEffect(() => {
    let active = true;
    reelsApi
      .getFeed({ focusReelId: initialFocusId, limit: 20, offset: 0 })
      .then((data) => {
        if (!active) return;
        const list = data.reels || [];
        setReels(list);
        setHasMore(Boolean(data.hasMore));
        setNextOffset(Number(data.nextOffset) || list.length);
        setActiveIndex(0);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialFocusId]);

  const displayedReels =
    feedMode === 'trending'
      ? [...reels].sort((a, b) => (b.views_count || 0) + (b.likes_count || 0) - ((a.views_count || 0) + (a.likes_count || 0)))
      : reels;

  const activeReel = displayedReels[activeIndex] || displayedReels[0] || null;
  const nextReel =
    displayedReels.length > 1 ? displayedReels[(activeIndex + 1) % displayedReels.length] : null;
  const nextNextReel =
    displayedReels.length > 2 ? displayedReels[(activeIndex + 2) % displayedReels.length] : null;

  // Keep browser URL synced with the exact active video (?v=<reelId>) for true per-video sharing
  useEffect(() => {
    if (!activeReel?.id) return;
    const nextUrl = `${window.location.pathname}?v=${encodeURIComponent(activeReel.id)}`;
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [activeReel?.id]);

  // Infinite pagination: when within 3 reels of the end, load next batch seamlessly
  useEffect(() => {
    if (!hasMore || loadingMoreRef.current || displayedReels.length === 0) return;
    if (activeIndex < displayedReels.length - 3) return;
    let cancelled = false;
    loadingMoreRef.current = true;
    reelsApi
      .getFeed({ limit: 20, offset: nextOffset })
      .then((data) => {
        if (cancelled) return;
        const incoming = data.reels || [];
        setReels((prev) => {
          const seen = new Set(prev.map((r) => r.id));
          const unique = incoming.filter((r) => !seen.has(r.id));
          return [...prev, ...unique];
        });
        setHasMore(Boolean(data.hasMore));
        setNextOffset(Number(data.nextOffset) || nextOffset + incoming.length);
      })
      .catch(() => {})
      .finally(() => {
        loadingMoreRef.current = false;
      });
    return () => {
      cancelled = true;
    };
  }, [activeIndex, displayedReels.length, hasMore, nextOffset]);

  const goNext = useCallback(() => {
    if (displayedReels.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % displayedReels.length);
  }, [displayedReels.length]);

  const goPrev = useCallback(() => {
    if (displayedReels.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + displayedReels.length) % displayedReels.length);
  }, [displayedReels.length]);

  // Keyboard navigation (ArrowUp / ArrowDown / M for mute)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (planModalOpen || publishOpen || displayedReels.length === 0) return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'm' || e.key === 'M') {
        setIsMuted((m) => !m);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [displayedReels.length, planModalOpen, publishOpen, goNext, goPrev]);

  const handleWheel = (e) => {
    if (planModalOpen || publishOpen || displayedReels.length <= 1) return;
    const now = Date.now();
    if (now - wheelLockRef.current < 480) return;
    if (Math.abs(e.deltaY) < 28) return;
    wheelLockRef.current = now;
    if (e.deltaY > 0) goNext();
    else goPrev();
  };

  const handleTouchStart = (e) => {
    touchStartYRef.current = e.touches?.[0]?.clientY || 0;
  };

  const handleTouchEnd = (e) => {
    const endY = e.changedTouches?.[0]?.clientY || 0;
    const delta = touchStartYRef.current - endY;
    if (Math.abs(delta) < 45) return;
    if (delta > 0) goNext();
    else goPrev();
  };

  const enqueueInteraction = useCallback((reelId, action, watchSeconds = 0) => {
    batchQueueRef.current.push({ reelId, action, watchSeconds, timestamp: Date.now() });
  }, []);

  const handleInteraction = useCallback(
    async (reelId, action, watchSeconds = 0) => {
      if (action === 'watch') {
        enqueueInteraction(reelId, 'watch', watchSeconds);
        return;
      }
      setBusyAction(true);
      try {
        const data = await reelsApi.recordInteraction(reelId, action, watchSeconds);
        if (data?.reels) mergeReelsMetadata(data.reels);
        if (action === 'save') {
          const updated = data?.reels?.find((r) => r.id === reelId);
          showToast(
            updated && updated.isSaved === false
              ? 'تمت الإزالة من المفضلة'
              : 'تم حفظ المكان في شاشة المفضلة ✓'
          );
        }
      } catch {
        // ignore
      } finally {
        setBusyAction(false);
      }
    },
    [mergeReelsMetadata, enqueueInteraction, showToast]
  );

  // Per-video deep-link share (/reels?v=<reelId>)
  const handleShareReel = useCallback(
    async (reel) => {
      if (!reel?.id) return;
      enqueueInteraction(reel.id, 'share', 0);
      const shareUrl = `${window.location.origin}/reels?v=${encodeURIComponent(reel.id)}`;
      const shareTitle = reel.place_name_ar || reel.title_ar || 'ريل سياحي على ترافورا';

      if (typeof navigator?.share === 'function') {
        try {
          await navigator.share({
            title: shareTitle,
            text: reel.short_info_ar || shareTitle,
            url: shareUrl,
          });
          showToast('تمت مشاركة الفيديو ✓');
          return;
        } catch {
          // User cancelled native share or unsupported -> fallback to clipboard
        }
      }

      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl).catch(() => {});
      }
      showToast('تم نسخ رابط هذا الفيديو ✓');
    },
    [enqueueInteraction, showToast]
  );

  const handleBuildPlan = useCallback(
    async (reelId, daysCount = planDays) => {
      setPlanReelId(reelId);
      setPlanDays(daysCount);
      setPlanModalOpen(true);
      setPlanLoading(true);
      try {
        const plan = await reelsApi.buildTripPlan(reelId, daysCount);
        setGeneratedPlan(plan);
      } catch {
        setPlanModalOpen(false);
      } finally {
        setPlanLoading(false);
      }
    },
    [planDays]
  );

  const handlePublishReel = async (payload) => {
    const created = await reelsApi.publishReel(payload);
    const data = await reelsApi.getFeed({ focusReelId: created.id, limit: 20, offset: 0 });
    setReels(data.reels || []);
    setHasMore(Boolean(data.hasMore));
    setNextOffset(Number(data.nextOffset) || (data.reels || []).length);
    setActiveIndex(0);
    showToast('تم نشر الريل بنجاح ✓');
  };

  return (
    <div
      dir="rtl"
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative flex h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#070B14] text-white font-['Cairo']"
    >
      {/* Top Bar: Clickable Logo (Home) + TikTok Tabs + Publish Button */}
      <div className="absolute inset-x-0 top-3.5 z-30 flex items-center justify-between px-4 sm:px-6">
        <Link
          to="/"
          aria-label="العودة للرئيسية"
          className="inline-flex items-center rounded-2xl bg-white/95 px-2.5 py-1 shadow-lg transition hover:scale-[1.02]"
        >
          <TravoraBrandLogo compact />
        </Link>

        <div className="flex items-center gap-1 rounded-full bg-black/50 p-1 backdrop-blur-md border border-white/15">
          <button
            type="button"
            onClick={() => {
              setFeedMode('forYou');
              setActiveIndex(0);
            }}
            className={`rounded-full px-3.5 py-1 text-xs font-extrabold transition cursor-pointer ${
              feedMode === 'forYou' ? 'bg-white text-[#0D2447]' : 'text-white/75 hover:text-white'
            }`}
          >
            لك
          </button>
          <button
            type="button"
            onClick={() => {
              setFeedMode('trending');
              setActiveIndex(0);
            }}
            className={`rounded-full px-3.5 py-1 text-xs font-extrabold transition cursor-pointer ${
              feedMode === 'trending' ? 'bg-white text-[#0D2447]' : 'text-white/75 hover:text-white'
            }`}
          >
            الرائج
          </button>
        </div>

        <button
          type="button"
          onClick={() => setPublishOpen(true)}
          className="rounded-full bg-white/15 border border-white/20 px-3.5 py-1.5 text-xs font-black text-white backdrop-blur-md transition hover:bg-white/25 cursor-pointer"
        >
          + نشر ريل
        </button>
      </div>

      {/* Subtle Toast */}
      {toastMsg && (
        <div className="fixed top-16 left-1/2 z-40 -translate-x-1/2 rounded-full bg-black/80 border border-white/15 px-4 py-1.5 text-xs font-extrabold text-white shadow-xl backdrop-blur-md">
          {toastMsg}
        </div>
      )}

      {/* Main Centered 9:16 TikTok Feed Stage (strictly 1 mounted player at a time) */}
      {loading ? (
        <div className="flex flex-col items-center gap-3 text-white/70">
          <span className="size-9 animate-spin rounded-full border-4 border-[#00C4FF] border-t-transparent" />
          <p className="text-xs font-bold">جارٍ تحميل الريلز...</p>
        </div>
      ) : displayedReels.length === 0 ? (
        <div className="mx-4 max-w-sm rounded-3xl border border-white/10 bg-white/5 p-8 text-center backdrop-blur-md">
          <div className="text-4xl mb-3">🎬</div>
          <h2 className="text-base font-black text-white">لا توجد ريلز منشورة بعد</h2>
          <p className="mt-1.5 text-xs text-white/65">
            كن أول من يشارك فيديو قصير لتجربته السياحية أو مطعمه على ترافورا.
          </p>
          <button
            type="button"
            onClick={() => setPublishOpen(true)}
            className="mt-4 rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2.5 text-xs font-black text-white shadow-lg cursor-pointer"
          >
            + ارفع أول ريل الآن
          </button>
        </div>
      ) : (
        <div className="relative flex h-screen sm:h-[calc(100vh-28px)] max-h-[860px] w-full max-w-[440px] items-center justify-center sm:py-2">
          <ReelCardPlayer
            key={activeReel?.id}
            reel={activeReel}
            nextReel={nextReel}
            nextNextReel={nextNextReel}
            isMuted={isMuted}
            forcePaused={planModalOpen || publishOpen}
            tabHidden={tabHidden}
            onToggleMute={() => setIsMuted((m) => !m)}
            onAutoplayMutedFallback={() => setIsMuted(true)}
            busyAction={busyAction}
            onLike={(id) => handleInteraction(id, 'like')}
            onSave={(id) => handleInteraction(id, 'save')}
            onShare={handleShareReel}
            onBuildPlan={(id) => handleBuildPlan(id, 3)}
            onWatchSignal={(id, sec) => handleInteraction(id, 'watch', sec)}
          />

          {displayedReels.length > 1 && (
            <div className="hidden md:flex flex-col items-center gap-3 absolute -left-16 top-1/2 -translate-y-1/2">
              <button
                type="button"
                onClick={goPrev}
                aria-label="الريل السابق"
                className="flex size-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-sm font-black text-white backdrop-blur-md transition hover:bg-white/20 cursor-pointer"
              >
                ▲
              </button>
              <span className="text-[11px] font-bold text-white/60">
                {activeIndex + 1} / {displayedReels.length}
              </span>
              <button
                type="button"
                onClick={goNext}
                aria-label="الريل التالي"
                className="flex size-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-sm font-black text-white backdrop-blur-md transition hover:bg-white/20 cursor-pointer"
              >
                ▼
              </button>
            </div>
          )}
        </div>
      )}

      {planModalOpen && (
        <ReelPlanModal
          plan={generatedPlan}
          loading={planLoading}
          days={planDays}
          onChangeDays={(d) => {
            if (planReelId) handleBuildPlan(planReelId, d);
          }}
          onClose={() => {
            setPlanModalOpen(false);
            setGeneratedPlan(null);
          }}
        />
      )}

      {publishOpen && (
        <PublishReelModal
          onClose={() => setPublishOpen(false)}
          onPublish={handlePublishReel}
        />
      )}
    </div>
  );
}
