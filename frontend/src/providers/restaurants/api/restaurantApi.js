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

export const restaurantProviderApi = {
  submitRestaurantApplication: (payload) =>
    adminApi.submitPartnerApplication({
      ...payload,
      partnerType: 'restaurant',
    }),
  listRestaurants: async () => {
    const res = await fetch('/api/providers/restaurants', { credentials: 'include' });
    return res.json();
  },
  getDashboard: async ({ providerId, userId } = {}) => {
    const qs = new URLSearchParams();
    if (providerId) qs.set('providerId', providerId);
    if (userId) qs.set('userId', userId);
    const json = await requestJson(`/api/providers/restaurants/dashboard?${qs.toString()}`);
    return json.data;
  },

  // Menu
  addMenuItem: (payload) =>
    requestJson('/api/providers/restaurants/menu-items', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateMenuItem: (itemId, payload) =>
    requestJson(`/api/providers/restaurants/menu-items/${encodeURIComponent(itemId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteMenuItem: (itemId, { providerId, userId } = {}) => {
    const qs = new URLSearchParams();
    if (providerId) qs.set('providerId', providerId);
    if (userId) qs.set('userId', userId);
    return requestJson(
      `/api/providers/restaurants/menu-items/${encodeURIComponent(itemId)}?${qs.toString()}`,
      { method: 'DELETE' }
    );
  },

  // Reservations
  addReservation: (payload) =>
    requestJson('/api/providers/restaurants/reservations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateReservationStatus: (resId, payload) =>
    requestJson(`/api/providers/restaurants/reservations/${encodeURIComponent(resId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Reels Studio
  createReel: (payload) =>
    requestJson('/api/providers/restaurants/reels', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateReel: (reelId, payload) =>
    requestJson(`/api/providers/restaurants/reels/${encodeURIComponent(reelId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteReel: (reelId) =>
    requestJson(`/api/providers/restaurants/reels/${encodeURIComponent(reelId)}`, {
      method: 'DELETE',
    }),

  // Offers
  addOffer: (payload) =>
    requestJson('/api/providers/restaurants/offers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateOffer: (offerId, payload) =>
    requestJson(`/api/providers/restaurants/offers/${encodeURIComponent(offerId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteOffer: (offerId, { providerId, userId } = {}) => {
    const qs = new URLSearchParams();
    if (providerId) qs.set('providerId', providerId);
    if (userId) qs.set('userId', userId);
    return requestJson(
      `/api/providers/restaurants/offers/${encodeURIComponent(offerId)}?${qs.toString()}`,
      { method: 'DELETE' }
    );
  },

  // Reviews
  replyToReview: (reviewId, payload) =>
    requestJson(`/api/providers/restaurants/reviews/${encodeURIComponent(reviewId)}/reply`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Profile & Settings
  updateProfile: (payload) =>
    requestJson('/api/providers/restaurants/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  updateSettings: (payload) =>
    requestJson('/api/providers/restaurants/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Support
  createSupportTicket: (payload) =>
    requestJson('/api/providers/restaurants/support-tickets', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
