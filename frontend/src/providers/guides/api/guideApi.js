import { adminApi } from '../../../shared/api/adminApi';

async function requestJson(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.message || 'حدث خطأ أثناء تنفيذ العملية');
  return json;
}

function buildQs({ providerId, userId } = {}) {
  const qs = new URLSearchParams();
  if (providerId) qs.set('providerId', providerId);
  if (userId) qs.set('userId', userId);
  return qs.toString();
}

export const guideProviderApi = {
  submitGuideApplication: (payload) =>
    adminApi.submitPartnerApplication({
      ...payload,
      partnerType: 'guide',
    }),
  listGuides: async () => {
    const res = await fetch('/api/providers/guides', { credentials: 'include' });
    return res.json();
  },
  getDashboard: async (ctx = {}) => {
    const json = await requestJson(`/api/providers/guides/dashboard?${buildQs(ctx)}`);
    return json.data;
  },

  // Tours
  addGuidedTour: (payload) =>
    requestJson('/api/providers/guides/tours', { method: 'POST', body: JSON.stringify(payload) }),
  updateGuidedTour: (tourId, payload) =>
    requestJson(`/api/providers/guides/tours/${encodeURIComponent(tourId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteGuidedTour: (tourId, ctx = {}) =>
    requestJson(`/api/providers/guides/tours/${encodeURIComponent(tourId)}?${buildQs(ctx)}`, {
      method: 'DELETE',
    }),

  // Bookings
  addBooking: (payload) =>
    requestJson('/api/providers/guides/bookings', { method: 'POST', body: JSON.stringify(payload) }),
  updateBookingStatus: (bookingId, payload) =>
    requestJson(`/api/providers/guides/bookings/${encodeURIComponent(bookingId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Reels
  createReel: (payload) =>
    requestJson('/api/providers/guides/reels', { method: 'POST', body: JSON.stringify(payload) }),
  updateReel: (reelId, payload) =>
    requestJson(`/api/providers/guides/reels/${encodeURIComponent(reelId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteReel: (reelId) =>
    requestJson(`/api/providers/guides/reels/${encodeURIComponent(reelId)}`, { method: 'DELETE' }),

  // Schedule
  addScheduleSlot: (payload) =>
    requestJson('/api/providers/guides/schedule', { method: 'POST', body: JSON.stringify(payload) }),
  deleteScheduleSlot: (slotId, ctx = {}) =>
    requestJson(`/api/providers/guides/schedule/${encodeURIComponent(slotId)}?${buildQs(ctx)}`, {
      method: 'DELETE',
    }),

  // Reviews & Messages
  replyToReview: (reviewId, payload) =>
    requestJson(`/api/providers/guides/reviews/${encodeURIComponent(reviewId)}/reply`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  addMessage: (payload) =>
    requestJson('/api/providers/guides/messages', { method: 'POST', body: JSON.stringify(payload) }),

  // Profile, Settings, Support
  updateProfile: (payload) =>
    requestJson('/api/providers/guides/profile', { method: 'PATCH', body: JSON.stringify(payload) }),
  updateSettings: (payload) =>
    requestJson('/api/providers/guides/settings', { method: 'PATCH', body: JSON.stringify(payload) }),
  createSupportTicket: (payload) =>
    requestJson('/api/providers/guides/support-tickets', { method: 'POST', body: JSON.stringify(payload) }),
};
