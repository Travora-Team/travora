import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import nileDinnerImg from '../../assets/section3/nile-dinner.webp';
import luxorImg from '../../assets/section2/luxor.webp';
import transportImg from '../../assets/section4/transport.webp';
import { useAuth } from '../../shared/context/AuthContext';
import { useLanguage } from '../../shared/context/LanguageContext';
import { DashboardModal } from '../../shared/components/DashboardModal';
import { BookingVoucherModal } from '../../shared/components/BookingVoucherModal';
import { myTripsApi } from '../MyTrips/api/myTripsApi';

const SERVICE_CONFIG = {
  restaurants: {
    bannerImg: nileDinnerImg,
    badgeAr: '🍽️ المطاعم والتجارب الفاخرة',
    badgeEn: '🍽️ Fine Dining & Restaurants',
    titleAr: 'اكتشف أرقى المطاعم واحجز طاولتك فوراً',
    titleEn: 'Discover Top Restaurants & Reserve Instantly',
    subtitleAr: 'مأكولات مصرية وعالمية بإطلالات ساحرة وتأكيد حجز فوري',
    subtitleEn: 'Curated Egyptian & international dining with instant confirmation',
    countLabelAr: 'مطعم متاح',
    countLabelEn: 'Restaurants',
    ctaAr: 'احجز طاولة',
    ctaEn: 'Reserve Table',
    modalTitleAr: '🍽️ حجز طاولة فوري',
    modalTitleEn: 'Reserve a Table',
    endpoint: '/api/providers/restaurants',
    listKey: 'restaurants',
    bookEndpoint: '/api/providers/restaurants/reservations',
  },
  guides: {
    bannerImg: luxorImg,
    badgeAr: '🧭 المرشدون السياحيون المعتمدون',
    badgeEn: '🧭 Verified Tour Guides',
    titleAr: 'استكشف مصر مع نخبة المرشدين السياحيين المرخصين',
    titleEn: 'Explore Egypt with Licensed Private Guides',
    subtitleAr: 'جولات خاصة بلغات متعددة وتجارب تاريخية وثقافية لا تُنسى',
    subtitleEn: 'Private multilingual tours tailored to your pace and interests',
    countLabelAr: 'مرشد معتمد',
    countLabelEn: 'Verified Guides',
    ctaAr: 'احجز جولة',
    ctaEn: 'Book Guide',
    modalTitleAr: '🧭 حجز جولة مع مرشد سياحي',
    modalTitleEn: 'Book a Private Tour',
    endpoint: '/api/providers/guides',
    listKey: 'guides',
    bookEndpoint: '/api/providers/guides/bookings',
  },
  transport: {
    bannerImg: transportImg,
    badgeAr: '🚐 النقل السياحي والليموزين',
    badgeEn: '🚐 Tourism Transfers & Limousine',
    titleAr: 'احجز سيارتك الخاصة أو توصيل المطار بكل راحة',
    titleEn: 'Book Private Transfers & Airport Limousine',
    subtitleAr: 'سيارات حديثة ومكيفة وسائقون محترفون متاحون 24/7 في جميع المدن',
    subtitleEn: 'Modern air-conditioned vehicles & professional chauffeurs 24/7',
    countLabelAr: 'خدمة نقل متاحة',
    countLabelEn: 'Vehicles Ready',
    ctaAr: 'احجز الآن',
    ctaEn: 'Book Transfer',
    modalTitleAr: '🚐 حجز نقل سياحي فوري',
    modalTitleEn: 'Book a Transfer',
    endpoint: '/api/providers/transport',
    listKey: 'transportServices',
    bookEndpoint: '/api/providers/transport/bookings',
  },
};

export default function TravelerServicesScreen({ serviceType = 'restaurants' }) {
  const cfg = SERVICE_CONFIG[serviceType] || SERVICE_CONFIG.restaurants;
  const { user } = useAuth();
  const { isAr, dir } = useLanguage();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('all');

  const [selectedItem, setSelectedItem] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedIds, setSavedIds] = useState(new Set());
  const normalizedItemType =
    serviceType === 'restaurants' ? 'restaurant' : serviceType === 'guides' ? 'guide' : 'transport';

  useEffect(() => {
    let active = true;
    myTripsApi
      .listFavorites()
      .then((favs) => {
        if (!active) return;
        setSavedIds(
          new Set(favs.filter((f) => f.item_type === normalizedItemType).map((f) => String(f.item_id)))
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [normalizedItemType]);

  const handleToggleFavorite = async (item) => {
    const idStr = String(item.id);
    try {
      const res = await myTripsApi.toggleFavorite({
        itemType: normalizedItemType,
        itemId: idStr,
        titleAr: item.name_ar,
        cityAr: item.destination_name || 'مصر',
        subtitleAr: item.cuisine_ar || item.description_ar || '',
        priceEgp: item.price_minor ? Math.round(Number(item.price_minor) / 100) : 0,
        routePath: `/${serviceType}`,
      });
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (res?.saved) next.add(idStr);
        else next.delete(idStr);
        return next;
      });
    } catch {
      // ignore
    }
  };
  const [form, setForm] = useState({
    guestName: user?.fullName || user?.name || '',
    guestPhone: '',
    date: new Date().toISOString().slice(0, 10),
    time: serviceType === 'restaurants' ? '20:30 مساءً' : '09:00 صباحاً',
    guestsCount: 2,
    paymentMethod: 'card',
    notes: '',
  });

  useEffect(() => {
    let active = true;
    fetch(cfg.endpoint, { credentials: 'include' })
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        const list = json?.data?.[cfg.listKey] || [];
        setItems(list);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [cfg.endpoint, cfg.listKey]);

  const cities = Array.from(
    new Set(items.map((it) => it.destination_name).filter(Boolean))
  );

  const filtered = items.filter((it) => {
    if (cityFilter !== 'all' && it.destination_name !== cityFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (it.name_ar || '').toLowerCase().includes(q) ||
      (it.name_en || '').toLowerCase().includes(q) ||
      (it.destination_name || '').toLowerCase().includes(q) ||
      (it.cuisine_ar || '').toLowerCase().includes(q)
    );
  });

  const openBooking = (item) => {
    setSelectedItem(item);
    setConfirmedBooking(null);
    setErrorMsg('');
    setForm((p) => ({
      ...p,
      guestName: p.guestName || user?.fullName || user?.name || '',
    }));
  };

  const handleBook = async (e) => {
    e.preventDefault();
    if (!selectedItem || !form.guestName.trim()) return;
    setSubmitting(true);
    setErrorMsg('');

    try {
      const unitPrice =
        serviceType === 'transport'
          ? Math.round((Number(selectedItem.price_minor) || 180000) / 100)
          : serviceType === 'guides'
            ? 2500
            : 450 * Math.max(1, Number(form.guestsCount) || 2);

      const booking = await myTripsApi.bookService({
        providerId: selectedItem.provider_id,
        serviceType: serviceType === 'restaurants' ? 'restaurant' : serviceType === 'guides' ? 'guide' : 'transport',
        serviceNameAr: selectedItem.name_ar,
        guestName: form.guestName,
        guestPhone: form.guestPhone,
        bookingDate: form.date,
        bookingTime: form.time,
        guestsCount: form.guestsCount,
        amountEgp: unitPrice,
        paymentMethod: form.paymentMethod,
        notes: form.notes,
        vehicleCategory: selectedItem.seats >= 15 ? 'bus' : selectedItem.seats >= 6 ? 'van' : 'sedan',
      });
      setSelectedItem(null);
      setConfirmedBooking(booking);
    } catch (err) {
      setErrorMsg(err.message || 'تعذر إتمام الحجز');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      dir={dir}
      className="min-h-screen bg-[#EEF5FC] text-[#0D2447] pt-24 pb-14 px-4 sm:px-6 font-['Cairo']"
    >
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Scenic Service Banner */}
        <div className="relative overflow-hidden rounded-3xl border border-white/80 bg-white shadow-[0_12px_32px_rgba(13,36,71,0.06)] min-h-[168px]">
          <img src={cfg.bannerImg} alt="" className="absolute inset-0 h-full w-full object-cover object-center" />
          <div
            className={`absolute inset-0 ${
              isAr
                ? 'bg-gradient-to-l from-[#EAF4FD]/95 via-[#EAF4FD]/85 to-transparent'
                : 'bg-gradient-to-r from-[#EAF4FD]/95 via-[#EAF4FD]/85 to-transparent'
            }`}
          />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-5 py-6 sm:px-8">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BCE3FF] bg-white/95 px-3 py-0.5 text-[11px] font-black text-[#0077CC] shadow-2xs">
                {isAr ? cfg.badgeAr : cfg.badgeEn}
              </span>
              <h1 className="mt-2 text-xl sm:text-2xl font-black text-[#0D2447]">
                {isAr ? cfg.titleAr : cfg.titleEn}
              </h1>
              <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#4A6B94]">
                {isAr ? cfg.subtitleAr : cfg.subtitleEn}
              </p>
            </div>
            <div className="rounded-2xl border border-white/80 bg-white/95 px-4 py-2.5 text-center shadow-xs">
              <div className="text-[11px] font-bold text-[#64748B]">{isAr ? cfg.countLabelAr : cfg.countLabelEn}</div>
              <div className="text-lg font-black text-[#0099FF]">{filtered.length}</div>
            </div>
          </div>
        </div>

        {/* Floating Search & City Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#E3EEF8] bg-white p-4 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isAr ? '🔍 ابحث بالاسم أو المدينة...' : '🔍 Search by name or city...'}
            className="h-10 flex-1 min-w-[220px] rounded-full border border-[#DCEBFA] bg-[#F8FBFF] px-4 text-xs outline-none focus:border-[#0099FF] focus:bg-white"
          />
          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="h-10 rounded-full border border-[#DCEBFA] bg-[#F8FBFF] px-4 text-xs font-bold outline-none focus:border-[#0099FF] focus:bg-white"
          >
            <option value="all">{isAr ? 'جميع المدن' : 'All Cities'}</option>
            {cities.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <div className="flex gap-1.5">
            {[
              { id: 'restaurants', to: '/restaurants', ar: '🍽️ المطاعم', en: 'Dining' },
              { id: 'guides', to: '/guides', ar: '🧭 المرشدون', en: 'Guides' },
              { id: 'transport', to: '/transport', ar: '🚐 النقل', en: 'Transport' },
            ].map((lnk) => (
              <Link
                key={lnk.id}
                to={lnk.to}
                className={`rounded-full px-3.5 py-2 text-xs font-extrabold transition ${
                  serviceType === lnk.id
                    ? 'bg-gradient-to-l from-[#00C4FF] to-[#007BFF] text-white shadow-2xs'
                    : 'bg-[#EEF5FC] text-[#475569] hover:text-[#0099FF]'
                }`}
              >
                {isAr ? lnk.ar : lnk.en}
              </Link>
            ))}
          </div>
        </div>

        {/* Cards Grid */}
        {loading ? (
          <div className="rounded-3xl border border-[#E3EEF8] bg-white py-16 text-center text-xs font-bold text-[#64748B]">
            {isAr ? 'جارٍ تحميل الخيارات المتاحة...' : 'Loading available options...'}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#DCEBFA] bg-white py-16 text-center space-y-2">
            <p className="text-sm font-black text-[#0D2447]">
              {isAr ? 'لا توجد خدمات متاحة في هذا القسم حالياً' : 'No listings available yet'}
            </p>
            <p className="text-xs font-semibold text-[#64748B]">
              {isAr
                ? 'بمجرد انضمام وتفعيل شركاء جدد ستظهر خدماتهم هنا تلقائياً للحجز الفوري.'
                : 'Verified partner listings will appear here automatically.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between overflow-hidden rounded-3xl border border-[#E3EEF8] bg-white shadow-[0_8px_24px_rgba(13,36,71,0.04)] transition hover:-translate-y-0.5 hover:border-[#0099FF]"
              >
                <div>
                  <div className="relative h-44 w-full overflow-hidden">
                    <img src={cfg.bannerImg} alt={item.name_ar} className="h-full w-full object-cover" />
                    <span className="absolute top-3 right-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[10.5px] font-black text-[#0077CC] shadow-xs">
                      📍 {item.destination_name || (isAr ? 'مصر' : 'Egypt')}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleFavorite(item)}
                      aria-label={savedIds.has(String(item.id)) ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
                      className={`absolute top-3 left-3 flex size-9 items-center justify-center rounded-full backdrop-blur-md shadow-xs transition hover:scale-110 cursor-pointer ${
                        savedIds.has(String(item.id))
                          ? 'bg-rose-500 text-white'
                          : 'bg-white/90 text-slate-600 hover:text-rose-500'
                      }`}
                    >
                      {savedIds.has(String(item.id)) ? '♥' : '♡'}
                    </button>
                  </div>
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="truncate text-base font-black text-[#0D2447]">{item.name_ar}</h2>
                      <span className="shrink-0 text-xs font-black text-amber-500">★ 4.9</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-[#64748B]">
                      {item.description_ar || item.bio_ar || item.cuisine_ar || (isAr ? 'خدمة سياحية معتمدة على منصة Travora' : 'Verified Travora partner service')}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5 text-[10.5px] font-bold text-[#4A6B94]">
                      {item.cuisine_ar && <span className="rounded-full bg-[#EEF8FF] px-2.5 py-0.5">🍽️ {item.cuisine_ar}</span>}
                      {item.license_reference && <span className="rounded-full bg-[#E6FBF6] px-2.5 py-0.5 text-emerald-700">✓ مرخّص</span>}
                      {item.seats && <span className="rounded-full bg-[#EEF8FF] px-2.5 py-0.5">👥 {item.seats} مقاعد</span>}
                      {item.price_minor && (
                        <span className="rounded-full bg-[#FFF4E5] px-2.5 py-0.5 text-amber-700">
                          {Math.round(Number(item.price_minor) / 100).toLocaleString(isAr ? 'ar-EG' : 'en-US')} ج.م
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="border-t border-[#EEF4FA] p-4 pt-3">
                  <button
                    type="button"
                    onClick={() => openBooking(item)}
                    className="flex h-10 w-full items-center justify-center rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] text-xs font-black text-white shadow-xs hover:opacity-95 cursor-pointer"
                  >
                    {isAr ? cfg.ctaAr : cfg.ctaEn}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Booking + Local Payment Checkout Modal */}
      <DashboardModal
        open={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        title={isAr ? cfg.modalTitleAr : cfg.modalTitleEn}
        subtitle={selectedItem?.name_ar}
      >
        <form onSubmit={handleBook} className="space-y-3 text-xs">
          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 font-bold text-rose-700">
              ✕ {errorMsg}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'الاسم الكامل *' : 'Full Name *'}</label>
              <input type="text" required value={form.guestName} onChange={(e) => setForm((p) => ({ ...p, guestName: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'رقم الهاتف *' : 'Phone *'}</label>
              <input type="text" required value={form.guestPhone} onChange={(e) => setForm((p) => ({ ...p, guestPhone: e.target.value }))} placeholder="+20 10..." className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'التاريخ' : 'Date'}</label>
              <input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2 outline-none" />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'الوقت' : 'Time'}</label>
              <input type="text" value={form.time} onChange={(e) => setForm((p) => ({ ...p, time: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'الأشخاص' : 'Guests'}</label>
              <input type="number" min={1} value={form.guestsCount} onChange={(e) => setForm((p) => ({ ...p, guestsCount: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" />
            </div>
          </div>

          {/* Local Payment Checkout Selector */}
          <div>
            <label className="mb-1.5 block font-bold">{isAr ? 'طريقة الدفع' : 'Payment Method'}</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'card', icon: '💳', ar: 'بطاقة بنكية', en: 'Bank Card' },
                { id: 'fawry', icon: '🧾', ar: 'فوري (Fawry)', en: 'Fawry' },
                { id: 'wallet', icon: '📱', ar: 'محفظة إلكترونية', en: 'E-Wallet' },
                { id: 'pay_on_arrival', icon: '💵', ar: 'الدفع عند الوصول', en: 'Pay on Arrival' },
              ].map((pm) => (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, paymentMethod: pm.id }))}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-start font-extrabold transition cursor-pointer ${
                    form.paymentMethod === pm.id
                      ? 'border-[#0099FF] bg-[#EEF8FF] text-[#0077CC]'
                      : 'border-[#DCEBFA] bg-[#F8FBFF] text-[#475569]'
                  }`}
                >
                  <span>{pm.icon}</span>
                  <span>{isAr ? pm.ar : pm.en}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block font-bold">
              {serviceType === 'transport'
                ? isAr ? 'مسار التوصيل (من ← إلى)' : 'Pickup → Dropoff'
                : isAr ? 'ملاحظات إضافية' : 'Notes'}
            </label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder={serviceType === 'transport' ? 'مطار القاهرة ← الزمالك' : isAr ? 'أي طلبات خاصة...' : 'Special requests...'}
              className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setSelectedItem(null)} className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer">
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button type="submit" disabled={submitting} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer disabled:opacity-60">
              {submitting ? '...' : isAr ? 'تأكيد وإصدار التذكرة' : 'Confirm & Issue E-Ticket'}
            </button>
          </div>
        </form>
      </DashboardModal>

      {/* Instant Printable E-Ticket / QR Voucher */}
      <BookingVoucherModal
        open={Boolean(confirmedBooking)}
        booking={confirmedBooking}
        isAr={isAr}
        onClose={() => setConfirmedBooking(null)}
      />
    </div>
  );
}
