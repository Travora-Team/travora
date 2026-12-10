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

function buildQs({ providerId, userId, subtype } = {}) {
  const qs = new URLSearchParams();
  if (providerId) qs.set('providerId', providerId);
  if (userId) qs.set('userId', userId);
  if (subtype) qs.set('subtype', subtype);
  return qs.toString();
}

export const transportProviderApi = {
  submitTransportApplication: (payload) =>
    adminApi.submitPartnerApplication({
      ...payload,
      partnerType: 'transport',
    }),
  listTransportServices: async () => {
    const res = await fetch('/api/providers/transport', { credentials: 'include' });
    return res.json();
  },
  getDashboard: async (ctx = {}) => {
    const json = await requestJson(`/api/providers/transport/dashboard?${buildQs(ctx)}`);
    return json.data;
  },

  // Fleet Vehicles
  addVehicleService: (payload) =>
    requestJson('/api/providers/transport/vehicles', { method: 'POST', body: JSON.stringify(payload) }),
  updateVehicle: (vehicleId, payload) =>
    requestJson(`/api/providers/transport/vehicles/${encodeURIComponent(vehicleId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteVehicle: (vehicleId, ctx = {}) =>
    requestJson(`/api/providers/transport/vehicles/${encodeURIComponent(vehicleId)}?${buildQs(ctx)}`, {
      method: 'DELETE',
    }),

  // Bookings
  addBooking: (payload) =>
    requestJson('/api/providers/transport/bookings', { method: 'POST', body: JSON.stringify(payload) }),
  updateBookingStatus: (bookingId, payload) =>
    requestJson(`/api/providers/transport/bookings/${encodeURIComponent(bookingId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Routes
  addRoute: (payload) =>
    requestJson('/api/providers/transport/routes', { method: 'POST', body: JSON.stringify(payload) }),
  deleteRoute: (routeId, ctx = {}) =>
    requestJson(`/api/providers/transport/routes/${encodeURIComponent(routeId)}?${buildQs(ctx)}`, {
      method: 'DELETE',
    }),

  // Reels (for ProviderReelsTab)
  createReel: (payload) =>
    requestJson('/api/providers/transport/reels', { method: 'POST', body: JSON.stringify(payload) }),
  updateReel: (reelId, payload) =>
    requestJson(`/api/providers/transport/reels/${encodeURIComponent(reelId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteReel: (reelId) =>
    requestJson(`/api/providers/transport/reels/${encodeURIComponent(reelId)}`, { method: 'DELETE' }),

  // Payouts, Settings, Support
  requestPayout: (payload) =>
    requestJson('/api/providers/transport/payouts', { method: 'POST', body: JSON.stringify(payload) }),
  updateSettings: (payload) =>
    requestJson('/api/providers/transport/settings', { method: 'PATCH', body: JSON.stringify(payload) }),
  createSupportTicket: (payload) =>
    requestJson('/api/providers/transport/support-tickets', { method: 'POST', body: JSON.stringify(payload) }),
};
