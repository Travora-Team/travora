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

export const hotelProviderApi = {
  submitHotelApplication: (payload) =>
    adminApi.submitPartnerApplication({
      ...payload,
      partnerType: 'hotel',
    }),
  listHotels: async () => {
    const res = await fetch('/api/providers/hotels', { credentials: 'include' });
    return res.json();
  },
  getDashboard: async (ctx = {}) => {
    const json = await requestJson(`/api/providers/hotels/dashboard?${buildQs(ctx)}`);
    return json.data;
  },

  // Rooms
  createRoomType: (payload) =>
    requestJson('/api/providers/hotels/rooms', { method: 'POST', body: JSON.stringify(payload) }),
  updateRoom: (roomId, payload) =>
    requestJson(`/api/providers/hotels/rooms/${encodeURIComponent(roomId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteRoom: (roomId, ctx = {}) =>
    requestJson(`/api/providers/hotels/rooms/${encodeURIComponent(roomId)}?${buildQs(ctx)}`, {
      method: 'DELETE',
    }),

  // Bookings
  addBooking: (payload) =>
    requestJson('/api/providers/hotels/bookings', { method: 'POST', body: JSON.stringify(payload) }),
  updateBookingStatus: (bookingId, payload) =>
    requestJson(`/api/providers/hotels/bookings/${encodeURIComponent(bookingId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Amenities
  addAmenity: (payload) =>
    requestJson('/api/providers/hotels/amenities', { method: 'POST', body: JSON.stringify(payload) }),
  deleteAmenity: (amenityId, ctx = {}) =>
    requestJson(`/api/providers/hotels/amenities/${encodeURIComponent(amenityId)}?${buildQs(ctx)}`, {
      method: 'DELETE',
    }),

  // Reels (for ProviderReelsTab)
  createReel: (payload) =>
    requestJson('/api/providers/hotels/reels', { method: 'POST', body: JSON.stringify(payload) }),
  updateReel: (reelId, payload) =>
    requestJson(`/api/providers/hotels/reels/${encodeURIComponent(reelId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteReel: (reelId) =>
    requestJson(`/api/providers/hotels/reels/${encodeURIComponent(reelId)}`, { method: 'DELETE' }),

  // Offers & Reviews
  addOffer: (payload) =>
    requestJson('/api/providers/hotels/offers', { method: 'POST', body: JSON.stringify(payload) }),
  updateOffer: (offerId, payload) =>
    requestJson(`/api/providers/hotels/offers/${encodeURIComponent(offerId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteOffer: (offerId, ctx = {}) =>
    requestJson(`/api/providers/hotels/offers/${encodeURIComponent(offerId)}?${buildQs(ctx)}`, {
      method: 'DELETE',
    }),
  replyToReview: (reviewId, payload) =>
    requestJson(`/api/providers/hotels/reviews/${encodeURIComponent(reviewId)}/reply`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Profile, Settings, Support
  updateProfile: (payload) =>
    requestJson('/api/providers/hotels/profile', { method: 'PATCH', body: JSON.stringify(payload) }),
  updateSettings: (payload) =>
    requestJson('/api/providers/hotels/settings', { method: 'PATCH', body: JSON.stringify(payload) }),
  createSupportTicket: (payload) =>
    requestJson('/api/providers/hotels/support-tickets', { method: 'POST', body: JSON.stringify(payload) }),
};
