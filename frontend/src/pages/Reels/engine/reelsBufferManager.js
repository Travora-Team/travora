import Hls from 'hls.js';

const MAX_CACHE_BYTES = 24 * 1024 * 1024; // 24 MB hard memory ceiling across preloaded reels
const TARGET_PRELOAD_SECONDS = 5.5; // Guarantee at least first 5 seconds preloaded

class ReelsBufferManager {
  constructor() {
    // url -> { data: ArrayBuffer | string, size: number, reelId: string, ts: number }
    this.cache = new Map();
    this.totalBytes = 0;
    // reelId -> AbortController
    this.inflight = new Map();
    this.suspended = false;
  }

  getCached(url) {
    const entry = this.cache.get(url);
    if (!entry) return null;
    // Refresh LRU timestamp
    entry.ts = Date.now();
    this.cache.delete(url);
    this.cache.set(url, entry);
    return entry.data;
  }

  setCached(url, data, reelId) {
    const size =
      typeof data === 'string'
        ? data.length * 2
        : data instanceof ArrayBuffer
          ? data.byteLength
          : 0;
    if (size === 0 || size > MAX_CACHE_BYTES / 2) return;

    if (this.cache.has(url)) {
      this.totalBytes -= this.cache.get(url).size;
      this.cache.delete(url);
    }

    this.cache.set(url, { data, size, reelId, ts: Date.now() });
    this.totalBytes += size;
    this.evictIfNeeded();
  }

  evictIfNeeded() {
    while (this.totalBytes > MAX_CACHE_BYTES && this.cache.size > 0) {
      const oldestKey = this.cache.keys().next().value;
      const oldest = this.cache.get(oldestKey);
      this.totalBytes -= oldest?.size || 0;
      this.cache.delete(oldestKey);
    }
  }

  // Keep ONLY active + next 2 reels in RAM; evict everything else immediately
  pruneOutsideWindow(keepReelIds = []) {
    const keepSet = new Set(keepReelIds.filter(Boolean));

    // Abort any inflight preload for reels outside the active window
    for (const [reelId, controller] of this.inflight.entries()) {
      if (!keepSet.has(reelId)) {
        controller.abort();
        this.inflight.delete(reelId);
      }
    }

    // Evict cached buffers belonging to reels outside the window
    for (const [url, entry] of this.cache.entries()) {
      if (!keepSet.has(entry.reelId)) {
        this.totalBytes -= entry.size;
        this.cache.delete(url);
      }
    }
  }

  // Called when tab goes to background -> abort all prefetch network & freeze memory
  suspend() {
    this.suspended = true;
    for (const controller of this.inflight.values()) {
      controller.abort();
    }
    this.inflight.clear();
  }

  resume() {
    this.suspended = false;
  }

  clearAll() {
    this.suspend();
    this.cache.clear();
    this.totalBytes = 0;
  }

  resolveUrl(baseUrl, relative) {
    if (/^https?:\/\//i.test(relative) || relative.startsWith('/')) return relative;
    const idx = baseUrl.lastIndexOf('/');
    return idx >= 0 ? `${baseUrl.slice(0, idx + 1)}${relative}` : relative;
  }

  // Preload first >= 5 seconds of a reel (HLS master + mid/low variant + first 2 .ts chunks OR MP4 range)
  async preloadReelFirst5Seconds(reel) {
    if (this.suspended || !reel?.id) return;
    if (this.inflight.has(reel.id)) return;

    const controller = new AbortController();
    this.inflight.set(reel.id, controller);

    try {
      if (reel.hls_url) {
        await this.preloadHls5s(reel.id, reel.hls_url, controller.signal);
      } else if (reel.video_url) {
        await this.preloadMp4Head(reel.id, reel.video_url, controller.signal);
      }
    } catch {
      // Aborted or offline — safe to ignore
    } finally {
      if (this.inflight.get(reel.id) === controller) {
        this.inflight.delete(reel.id);
      }
    }
  }

  async preloadHls5s(reelId, masterUrl, signal) {
    // 1. Fetch master.m3u8
    let masterText = this.getCached(masterUrl);
    if (!masterText) {
      const res = await fetch(masterUrl, { signal, credentials: 'include' });
      if (!res.ok) return;
      masterText = await res.text();
      this.setCached(masterUrl, masterText, reelId);
    }

    // Pick balanced startup variant (prefer 480p or first available for instant start)
    const variants = masterText
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'));
    if (!variants.length) return;
    const chosenVariant = variants.find((v) => v.includes('480p')) || variants[0];
    const variantUrl = this.resolveUrl(masterUrl, chosenVariant);

    // 2. Fetch variant index.m3u8
    let playlistText = this.getCached(variantUrl);
    if (!playlistText) {
      const res = await fetch(variantUrl, { signal, credentials: 'include' });
      if (!res.ok) return;
      playlistText = await res.text();
      this.setCached(variantUrl, playlistText, reelId);
    }

    // 3. Parse segment durations & fetch enough .ts chunks to cover >= 5 seconds
    const lines = playlistText.split('\n').map((l) => l.trim());
    let accumulatedSec = 0;
    let pendingDur = 4;

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (line.startsWith('#EXTINF:')) {
        const dur = parseFloat(line.slice(8).split(',')[0]);
        if (!Number.isNaN(dur) && dur > 0) pendingDur = dur;
      } else if (line && !line.startsWith('#')) {
        const segUrl = this.resolveUrl(variantUrl, line);
        if (!this.getCached(segUrl)) {
          const segRes = await fetch(segUrl, { signal, credentials: 'include' });
          if (segRes.ok) {
            const buf = await segRes.arrayBuffer();
            this.setCached(segUrl, buf, reelId);
          }
        }
        accumulatedSec += pendingDur;
        if (accumulatedSec >= TARGET_PRELOAD_SECONDS) break;
      }
    }
  }

  async preloadMp4Head(reelId, videoUrl, signal) {
    if (this.getCached(videoUrl)) return;
    const res = await fetch(videoUrl, {
      signal,
      credentials: 'include',
      headers: { Range: 'bytes=0-1048575' }, // First 1 MB (~5 seconds)
    });
    if (res.ok) {
      const buf = await res.arrayBuffer();
      this.setCached(videoUrl, buf, reelId);
    }
  }

  // Schedule lookahead for next TWO reels (i+1 first, then i+2) and prune old buffers
  syncLookaheadWindow(activeReel, nextReel1, nextReel2) {
    const keepIds = [activeReel?.id, nextReel1?.id, nextReel2?.id].filter(Boolean);
    this.pruneOutsideWindow(keepIds);

    if (this.suspended) return;

    // Prioritize i+1 immediately, then i+2 right after
    Promise.resolve()
      .then(() => (nextReel1 && nextReel1.id !== activeReel?.id ? this.preloadReelFirst5Seconds(nextReel1) : null))
      .then(() =>
        nextReel2 && nextReel2.id !== activeReel?.id && nextReel2.id !== nextReel1?.id
          ? this.preloadReelFirst5Seconds(nextReel2)
          : null
      )
      .catch(() => {});
  }
}

export const reelsBufferManager = new ReelsBufferManager();

// Custom Hls.js Cache-First Loader: serves preloaded master/variant/.ts segments in 0ms from RAM!
const DefaultHlsLoader = Hls.DefaultConfig.loader;

export class CachedHlsLoader extends DefaultHlsLoader {
  load(context, config, callbacks) {
    const reqUrl = context.url || '';
    let pathKey = reqUrl;
    try {
      const parsed = new URL(reqUrl, window.location.origin);
      pathKey = parsed.pathname + parsed.search;
    } catch {
      // keep raw
    }

    const cached = reelsBufferManager.getCached(pathKey) || reelsBufferManager.getCached(reqUrl);
    if (cached !== null) {
      const now = performance.now();
      const size = typeof cached === 'string' ? cached.length : cached.byteLength || 0;
      const stats = {
        aborted: false,
        loaded: size,
        total: size,
        chunkCount: 1,
        bwEstimate: 25000000,
        loading: { start: now, first: now, end: now },
        parsing: { start: now, end: now },
        buffering: { start: now, first: now, end: now },
      };
      // Serve asynchronously on next microtask so hls.js internal state stays clean
      queueMicrotask(() => {
        callbacks.onSuccess({ url: reqUrl, data: cached }, stats, context, null);
      });
      return;
    }

    super.load(context, config, callbacks);
  }
}
