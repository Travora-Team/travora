import { getOrCreateVisitorId } from '../../Reels/api/reelsApi';

export const myTripsApi = {
  getMyTrips: async () => {
    const visitorId = getOrCreateVisitorId();
    const res = await fetch(`/api/traveler/my-trips?visitorId=${encodeURIComponent(visitorId)}`, {
      credentials: 'include',
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'فشل تحميل رحلاتي وحجوزاتي');
    return json.data;
  },

  bookService: async (payload) => {
    const visitorId = getOrCreateVisitorId();
    const res = await fetch('/api/traveler/bookings/service', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ ...payload, visitorId }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'تعذر إتمام الحجز حالياً');
    return json.data.booking;
  },

  submitReview: async (payload) => {
    const res = await fetch('/api/traveler/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'تعذر إرسال التقييم');
    return json.data.review;
  },

  updateProfile: async (payload) => {
    const res = await fetch('/api/traveler/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'تعذر تحديث بيانات الحساب');
    return json.data.user;
  },

  saveTripPlan: async (payload) => {
    const visitorId = getOrCreateVisitorId();
    const res = await fetch('/api/traveler/plans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ ...payload, visitorId }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'تعذر حفظ خطة الرحلة');
    return json;
  },

  deleteTripPlan: async (planId) => {
    const res = await fetch(`/api/traveler/plans/${planId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'تعذر حذف الخطة');
    return json;
  },

  cancelBooking: async (bookingId) => {
    const res = await fetch(`/api/traveler/bookings/${bookingId}/cancel`, {
      method: 'PATCH',
      credentials: 'include',
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'تعذر إلغاء الحجز');
    return json;
  },

  createSupportTicket: async (payload) => {
    const visitorId = getOrCreateVisitorId();
    const res = await fetch('/api/traveler/support-tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ ...payload, visitorId }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'تعذر إرسال تذكرة الدعم');
    return json.data.ticket;
  },

  listFavorites: async () => {
    const visitorId = getOrCreateVisitorId();
    const res = await fetch(`/api/traveler/favorites?visitorId=${encodeURIComponent(visitorId)}`, {
      credentials: 'include',
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'تعذر تحميل المفضلة');
    return json.data.favorites || [];
  },

  toggleFavorite: async (payload) => {
    const visitorId = getOrCreateVisitorId();
    const res = await fetch('/api/traveler/favorites/toggle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ ...payload, visitorId }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'تعذر تحديث المفضلة');
    return json.data;
  },

  removeFavorite: async (favId) => {
    const res = await fetch(`/api/traveler/favorites/${favId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'تعذر إزالة العنصر');
    return json.data;
  },
};
