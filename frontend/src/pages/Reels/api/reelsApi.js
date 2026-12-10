const VISITOR_STORAGE_KEY = 'travora_reels_visitor_id';

export function getOrCreateVisitorId() {
  try {
    let existing = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (!existing) {
      existing = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
      window.localStorage.setItem(VISITOR_STORAGE_KEY, existing);
    }
    return existing;
  } catch {
    return 'v_session_guest';
  }
}

export const reelsApi = {
  getFeed: async ({ focusReelId, limit = 20, offset = 0 } = {}) => {
    const visitorId = getOrCreateVisitorId();
    const qs = new URLSearchParams({ visitorId, limit: String(limit), offset: String(offset) });
    if (focusReelId) qs.set('focusReelId', focusReelId);

    const res = await fetch(`/api/reels/feed?${qs.toString()}`, {
      credentials: 'include',
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'فشل تحميل الريلز السياحية');
    return json.data;
  },

  recordInteraction: async (reelId, action, watchSeconds = 0) => {
    const visitorId = getOrCreateVisitorId();
    const res = await fetch(`/api/reels/${reelId}/interact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ visitorId, action, watchSeconds }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'تعذر تسجيل التفاعل');
    return json.data;
  },

  // Stage 8: Batched telemetry ingestion
  flushInteractionsBatch: async (events = [], focusReelId = null) => {
    if (!events.length) return null;
    const visitorId = getOrCreateVisitorId();
    const res = await fetch('/api/reels/interactions/batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ visitorId, events, focusReelId }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'تعذر إرسال دفعة التفاعلات');
    return json.data;
  },

  sendBeaconBatch: (events = []) => {
    if (!events.length || typeof navigator?.sendBeacon !== 'function') return;
    const visitorId = getOrCreateVisitorId();
    const blob = new Blob([JSON.stringify({ visitorId, events })], { type: 'application/json' });
    navigator.sendBeacon('/api/reels/interactions/batch', blob);
  },

  buildTripPlan: async (reelId, days = 3) => {
    const visitorId = getOrCreateVisitorId();
    const res = await fetch(`/api/reels/${reelId}/build-plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ visitorId, days }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'تعذر بناء خطة الرحلة');
    return json.data.plan;
  },

  publishReel: async (payload) => {
    const res = await fetch('/api/reels', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'تعذر نشر الريل السياحي');
    return json.data.reel;
  },

  // Stage 1: Request Temporary Signed Upload URL
  createUploadSession: async ({ filename, mimeType, fileSize, providerId }) => {
    const res = await fetch('/api/reels/media/upload-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ filename, mimeType, fileSize, providerId }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'تعذر إنشاء رابط الرفع المؤقت');
    return json.data;
  },

  // Stage 2: Direct Streaming Upload with real XHR progress
  uploadVideoDirect: (uploadUrl, file, onProgress) =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', uploadUrl, true);
      xhr.withCredentials = true;
      xhr.setRequestHeader('Content-Type', file.type || 'video/mp4');
      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable && typeof onProgress === 'function') {
          onProgress(Math.round((ev.loaded / ev.total) * 100));
        }
      };
      xhr.onload = () => {
        try {
          const json = JSON.parse(xhr.responseText || '{}');
          if (xhr.status >= 200 && xhr.status < 300) resolve(json.data);
          else reject(new Error(json?.error?.message || 'فشل رفع ملف الفيديو'));
        } catch {
          reject(new Error('استجابة غير صالحة من خادم الرفع'));
        }
      };
      xhr.onerror = () => reject(new Error('انقطع الاتصال أثناء رفع الفيديو'));
      xhr.send(file);
    }),

  // Stages 3 & 4: Poll local FFmpeg HLS transcoding + webhook readiness
  getAssetStatus: async (assetId) => {
    const res = await fetch(`/api/reels/media/assets/${encodeURIComponent(assetId)}`, {
      credentials: 'include',
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'تعذر متابعة حالة المعالجة');
    return json.data.asset;
  },
};
