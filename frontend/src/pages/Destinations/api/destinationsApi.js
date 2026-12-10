import { getOrCreateVisitorId } from '../../Reels/api/reelsApi';

export const destinationsApi = {
  listDestinations: async ({ category = 'all', search = '' } = {}) => {
    const qs = new URLSearchParams();
    if (category && category !== 'all') qs.set('category', category);
    if (search.trim()) qs.set('search', search.trim());

    const res = await fetch(`/api/traveler/destinations?${qs.toString()}`, {
      credentials: 'include',
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'فشل تحميل الوجهات السياحية');
    return json.data;
  },

  getDestinationDetails: async (slug) => {
    const res = await fetch(`/api/traveler/destinations/${slug}`, {
      credentials: 'include',
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'فشل تحميل تفاصيل الوجهة');
    return json.data;
  },

  saveQuickDestinationPlan: async (destination, days = 3) => {
    const visitorId = getOrCreateVisitorId();
    const res = await fetch('/api/traveler/plans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        visitorId,
        titleAr: `رحلة استكشافية متكاملة إلى ${destination.name_ar}`,
        cityNameAr: destination.name_ar,
        days,
        totalEstimatedEgp: 9800 * Math.max(1, days - 1),
        sourceType: 'destination_explorer',
        planJson: {
          slug: destination.slug,
          tags: destination.tags_ar,
          description: destination.description_ar,
        },
      }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'تعذر حفظ الخطة');
    return json;
  },
};
