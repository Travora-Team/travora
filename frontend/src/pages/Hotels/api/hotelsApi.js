export const hotelsApi = {
  listHotels: async ({ city = 'all', minStars = 0, search = '' } = {}) => {
    const qs = new URLSearchParams();
    if (city && city !== 'all') qs.set('city', city);
    if (minStars > 0) qs.set('minStars', String(minStars));
    if (search.trim()) qs.set('search', search.trim());

    const res = await fetch(`/api/traveler/hotels?${qs.toString()}`, {
      credentials: 'include',
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'فشل تحميل قائمة الفنادق');
    return json.data;
  },

  bookHotel: async (payload) => {
    const res = await fetch('/api/traveler/bookings/hotel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'تعذر إتمام حجز الفندق');
    return json;
  },
};
