import { useEffect, useState } from 'react';
import hotelsImg from '../../../assets/section4/hotels.webp';
import { useAuth } from '../../../shared/context/AuthContext';
import { useLanguage } from '../../../shared/context/LanguageContext';
import {
  ProviderAreaChart,
  ProviderDashboardShell,
} from '../../../shared/components/ProviderDashboardShell';
import { DashboardStatsStrip } from '../../../shared/components/DashboardModal';
import {
  ProviderReelsTab,
  ProviderSupportTab,
} from '../../../shared/components/ProviderSharedTabs';
import { hotelProviderApi } from '../api/hotelApi';
import {
  HotelAmenitiesTab,
  HotelBookingsTab,
  HotelCustomersTab,
  HotelManagementTab,
  HotelOffersTab,
  HotelReportsTab,
  HotelReviewsTab,
  HotelRoomsTab,
  HotelSettingsTab,
} from '../components/HotelTabs';

function RoomDistributionDonut({ isAr, counts = {}, total = 0 }) {
  const deluxe = Number(counts.deluxe) || 0;
  const suite = Number(counts.suite) || 0;
  const standard = Number(counts.standard) || 0;
  const sum = deluxe + suite + standard || 1;
  const r = 42;
  const circ = 2 * Math.PI * r;
  const seg1 = (deluxe / sum) * circ;
  const seg2 = (suite / sum) * circ;
  const seg3 = (standard / sum) * circ;

  return (
    <div className="rounded-3xl border border-[#E3EEF8] bg-white p-4 sm:p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)] flex flex-col justify-between">
      <h3 className="text-sm font-black text-[#0D2447]">
        {isAr ? 'توزيع الحجوزات حسب نوع الغرفة' : 'Bookings by Room Type'}
      </h3>
      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="relative h-28 w-28 shrink-0">
          <svg viewBox="0 0 110 110" className="h-full w-full -rotate-90">
            <circle cx="55" cy="55" r={r} fill="none" stroke="#EEF4FA" strokeWidth="14" />
            {total > 0 && (
              <>
                <circle cx="55" cy="55" r={r} fill="none" stroke="#0099FF" strokeWidth="14" strokeDasharray={`${seg1} ${circ}`} strokeDashoffset="0" />
                <circle cx="55" cy="55" r={r} fill="none" stroke="#00C8A8" strokeWidth="14" strokeDasharray={`${seg2} ${circ}`} strokeDashoffset={-seg1} />
                <circle cx="55" cy="55" r={r} fill="none" stroke="#9B51E0" strokeWidth="14" strokeDasharray={`${seg3} ${circ}`} strokeDashoffset={-(seg1 + seg2)} />
              </>
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-lg font-black text-[#0D2447] leading-none">{total}</span>
            <span className="text-[10px] font-bold text-[#64748B]">{isAr ? 'حجز' : 'stays'}</span>
          </div>
        </div>

        <div className="flex-1 space-y-2 text-xs">
          {[
            { color: 'bg-[#0099FF]', ar: 'غرفة ديلوكس', en: 'Deluxe', val: deluxe },
            { color: 'bg-[#00C8A8]', ar: 'جناح فاخر', en: 'Suite', val: suite },
            { color: 'bg-[#9B51E0]', ar: 'غرفة عادية', en: 'Standard', val: standard },
          ].map((row) => (
            <div key={row.ar} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 rounded-full ${row.color}`} />
                <span className="font-bold text-[#475569]">{isAr ? row.ar : row.en}</span>
              </div>
              <span className="font-black text-[#0D2447]">{row.val}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function HotelDashboardScreen() {
  const { user } = useAuth();
  const { isAr } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [banner, setBanner] = useState({ msg: '', isErr: false });

  useEffect(() => {
    let active = true;
    hotelProviderApi
      .getDashboard({ providerId: user?.providerId, userId: user?.id })
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const refreshDashboard = async () => {
    setLoading(true);
    try {
      const res = await hotelProviderApi.getDashboard({
        providerId: user?.providerId,
        userId: user?.id,
      });
      setData(res);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const notify = (msg, isErr = false) => {
    setBanner({ msg, isErr });
    setTimeout(() => setBanner((b) => (b.msg === msg ? { msg: '', isErr: false } : b)), 4500);
  };

  const providerName =
    data?.provider?.name_ar || user?.providerName || (isAr ? 'فندق شريك ترافورا' : 'Travora Hotel Partner');
  const providerCtx = { providerId: data?.provider?.id || user?.providerId, userId: user?.id };
  const stats = data?.stats || {};
  const rooms = data?.rooms || [];
  const bookings = data?.bookings || [];
  const amenities = data?.amenities || [];
  const reels = data?.reels || [];
  const reviews = data?.reviews || [];
  const offers = data?.offers || [];
  const supportTickets = data?.supportTickets || [];
  const settings = data?.settings || {};
  const profile = data?.profile || {};

  const navItems = [
    { id: 'overview', icon: '⊞', labelAr: 'لوحة التحكم', labelEn: 'Dashboard' },
    { id: 'hotel', icon: '🏨', labelAr: 'إدارة الفندق', labelEn: 'Hotel Management' },
    { id: 'bookings', icon: '📅', labelAr: 'الحجوزات', labelEn: 'Bookings', badge: bookings.length },
    { id: 'rooms', icon: '🛏️', labelAr: 'الغرف والأسعار', labelEn: 'Rooms & Pricing', badge: rooms.length },
    { id: 'amenities', icon: '🏊', labelAr: 'الخدمات والمرافق', labelEn: 'Amenities', badge: amenities.length },
    { id: 'reels', icon: '🎬', labelAr: 'الريلز', labelEn: 'Reels', badge: reels.length },
    { id: 'customers', icon: '👥', labelAr: 'العملاء', labelEn: 'Guests' },
    { id: 'reviews', icon: '⭐', labelAr: 'التقييمات والمراجعات', labelEn: 'Reviews', badge: reviews.length },
    { id: 'reports', icon: '📊', labelAr: 'التقارير والإحصائيات', labelEn: 'Reports & Analytics' },
    { id: 'offers', icon: '🏷️', labelAr: 'العروض والخصومات', labelEn: 'Offers', badge: stats.activeOffersCount || 0 },
    { id: 'settings', icon: '⚙️', labelAr: 'الإعدادات', labelEn: 'Settings' },
    { id: 'support', icon: '🎧', labelAr: 'الدعم والمساعدة', labelEn: 'Help & Support', badge: stats.openSupportCount || 0 },
  ];

  // Important live alerts derived from real data
  const importantAlerts = [
    ...bookings
      .filter((b) => b.status === 'pending')
      .slice(0, 2)
      .map((b) => ({
        id: b.id,
        color: 'bg-[#0099FF]',
        text: isAr ? `طلب حجز جديد من ${b.guestName}` : `New booking from ${b.guestName}`,
        sub: b.checkIn,
        tab: 'bookings',
      })),
    ...reviews.slice(0, 1).map((rv) => ({
      id: rv.id,
      color: 'bg-emerald-500',
      text: isAr ? `تقييم جديد من ${rv.guestName}` : `New review from ${rv.guestName}`,
      sub: `${rv.rating || 5} ★`,
      tab: 'reviews',
    })),
    ...supportTickets
      .filter((t) => t.status === 'open')
      .slice(0, 1)
      .map((t) => ({
        id: t.id,
        color: 'bg-amber-500',
        text: isAr ? `تذكرة دعم مفتوحة: ${t.subject}` : `Open ticket: ${t.subject}`,
        sub: t.reference,
        tab: 'support',
      })),
  ];

  return (
    <ProviderDashboardShell
      providerName={providerName}
      roleSubtitleAr="شريك فندقي معتمد"
      roleSubtitleEn="Verified Hotel Partner"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onRefresh={refreshDashboard}
      loading={loading}
      notificationsCount={bookings.filter((b) => b.status === 'pending').length + (stats.openSupportCount || 0)}
    >
      {/* Scenic Hotel Banner matching the uploaded mockup */}
      <div className="relative overflow-hidden rounded-3xl border border-white/80 bg-white shadow-[0_12px_32px_rgba(13,36,71,0.06)] h-[136px] sm:h-[148px]">
        <img src={hotelsImg} alt="" className="h-full w-full object-cover object-center" />
        <div
          className={`absolute inset-0 ${
            isAr
              ? 'bg-gradient-to-l from-[#EAF4FD]/95 via-[#EAF4FD]/80 to-transparent'
              : 'bg-gradient-to-r from-[#EAF4FD]/95 via-[#EAF4FD]/80 to-transparent'
          }`}
        />
        <div className="relative z-10 flex h-full flex-col justify-center px-5 sm:px-7">
          <span className="mb-1.5 inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200 bg-white/95 px-3 py-0.5 text-[10.5px] font-black text-emerald-700 shadow-2xs">
            <span>✓</span>
            <span>{isAr ? `شريك فندقي معتمد • ${stats.starRating || 5} نجوم` : `Verified ${stats.starRating || 5}★ Hotel`}</span>
          </span>
          <h1 className="text-lg sm:text-2xl font-black text-[#0D2447]">
            {isAr ? 'مرحباً بك في لوحة تحكم الفندق' : 'Welcome to Hotel Dashboard'}
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#4A6B94]">
            {isAr
              ? 'إدارة فندقك وغرفك وحجوزات النزلاء والعروض بكل سهولة واحترافية مع Travora'
              : 'Manage your rooms, guest reservations, amenities, and offers with Travora'}
          </p>
        </div>
      </div>

      {banner.msg && (
        <div
          className={`rounded-2xl border px-4 py-2.5 text-xs font-extrabold ${
            banner.isErr
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {banner.isErr ? '✕ ' : '✓ '}
          {banner.msg}
        </div>
      )}

      {activeTab === 'overview' && (
        <>
          {/* 4 Pastel KPI Cards matching the mockup */}
          <DashboardStatsStrip
            items={[
              {
                label: isAr ? 'متوسط التقييم' : 'Average Rating',
                value: stats.avgRating || '—',
                icon: '⭐',
                bg: 'bg-[#FFF4E5]',
              },
              {
                label: isAr ? 'إجمالي الإيرادات' : 'Total Revenue',
                value: Number(stats.totalRevenueEgp || 0).toLocaleString(isAr ? 'ar-EG' : 'en-US'),
                unit: 'EGP',
                icon: '📈',
                bg: 'bg-[#E8F4FF]',
              },
              {
                label: isAr ? 'العملاء النشطين' : 'Active Guests',
                value: stats.activeGuestsCount || 0,
                icon: '👥',
                bg: 'bg-[#E6FBF6]',
              },
              {
                label: isAr ? 'إجمالي الحجوزات' : 'Total Bookings',
                value: bookings.length,
                icon: '🛏️',
                bg: 'bg-[#F1ECFF]',
              },
            ]}
          />

          {/* Middle Row: Latest Bookings Card + 30d Bookings Area Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 rounded-3xl border border-[#E3EEF8] bg-white p-4 sm:p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)] flex flex-col justify-between">
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-black text-[#0D2447]">
                    📅 {isAr ? 'أحدث الحجوزات' : 'Latest Reservations'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('bookings')}
                    className="text-[11px] font-extrabold text-[#0099FF] hover:underline cursor-pointer"
                  >
                    {isAr ? 'عرض جميع الحجوزات ←' : 'View All →'}
                  </button>
                </div>

                {bookings.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-6 text-center text-xs font-bold text-[#64748B]">
                    {isAr ? 'لا توجد حجوزات فندقية حالياً.' : 'No reservations yet.'}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {bookings.slice(0, 3).map((b) => (
                      <div
                        key={b.id}
                        onClick={() => setActiveTab('bookings')}
                        className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#EEF4FA] bg-[#F8FBFF] p-2.5 hover:border-[#0099FF] transition cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img src={hotelsImg} alt="" className="h-12 w-16 shrink-0 rounded-xl object-cover" />
                          <div className="min-w-0">
                            <div className="truncate text-xs font-black text-[#0D2447]">{b.guestName}</div>
                            <div className="mt-0.5 truncate text-[10.5px] text-[#64748B]">
                              {b.checkIn} • {b.nights} {isAr ? 'ليالي' : 'nights'}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${
                            b.status === 'pending'
                              ? 'bg-sky-50 border-sky-200 text-sky-700'
                              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          }`}
                        >
                          {b.status === 'pending' ? (isAr ? 'قيد الانتظار' : 'Pending') : (isAr ? 'مؤكدة' : 'Confirmed')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('rooms')}
                className="mt-4 flex h-9 w-full items-center justify-center rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] text-xs font-extrabold text-[#0077CC] hover:bg-[#EEF8FF] cursor-pointer"
              >
                {isAr ? '+ إدارة الغرف والأسعار ←' : '+ Manage Rooms & Rates →'}
              </button>
            </div>

            <div className="lg:col-span-7">
              <ProviderAreaChart
                titleAr="أداء الحجوزات خلال آخر 30 يوم"
                titleEn="Bookings Performance (30 Days)"
                metricLabelAr="ج.م إجمالي الإيرادات"
                metricLabelEn="EGP Revenue"
                totalValue={stats.totalRevenueEgp || 0}
              />
            </div>
          </div>

          {/* Bottom Row (3 cards matching the uploaded Hotel mockup!) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* 1. Elevate Hospitality Promo Card */}
            <div className="relative overflow-hidden rounded-3xl border border-[#DCEBFA] bg-gradient-to-br from-[#DDF1FF] via-[#EAF6FF] to-[#CBE9FF] p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)] flex flex-col justify-between">
              <div>
                <h3 className="text-base font-black text-[#0D2447]">
                  ✨ {isAr ? 'ارفع من مستوى ضيافتك' : 'Elevate Your Hospitality'}
                </h3>
                <p className="mt-1 text-xs font-semibold text-[#4A6B94] leading-relaxed">
                  {isAr
                    ? 'اعرض أجنحتك ومرافق فندقك عبر فيديوهات الريلز والعروض الموسمية مع خدمات Travora.'
                    : 'Showcase your suites and resort amenities with Reels and seasonal offers.'}
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('offers')}
                  className="rounded-full bg-[#0D2447] px-4 py-2 text-xs font-black text-white shadow-sm hover:bg-[#133463] cursor-pointer"
                >
                  {isAr ? 'اكتشف المزيد ←' : 'Explore Offers →'}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('reels')}
                  className="rounded-full bg-white border border-[#BCE3FF] px-3.5 py-2 text-xs font-black text-[#0077CC] cursor-pointer"
                >
                  {isAr ? '🎬 نشر ريل' : '🎬 Reel'}
                </button>
              </div>
            </div>

            {/* 2. Important Notifications Card */}
            <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)] flex flex-col justify-between">
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-black text-[#0D2447]">
                    📢 {isAr ? 'إشعارات مهمة' : 'Important Alerts'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('bookings')}
                    className="text-[11px] font-extrabold text-[#0099FF] hover:underline cursor-pointer"
                  >
                    {isAr ? 'عرض الكل ←' : 'View All →'}
                  </button>
                </div>

                {importantAlerts.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-5 text-center text-xs font-bold text-[#64748B]">
                    {isAr ? 'لا توجد تنبيهات عاجلة حالياً — كل شيء يعمل بسلاسة ✓' : 'No urgent alerts right now ✓'}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {importantAlerts.map((al) => (
                      <button
                        key={al.id}
                        type="button"
                        onClick={() => setActiveTab(al.tab)}
                        className="flex w-full items-center justify-between gap-2 rounded-xl bg-[#F8FBFF] border border-[#EEF4FA] px-3 py-2 text-start hover:border-[#0099FF] cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${al.color}`} />
                          <span className="truncate text-xs font-bold text-[#0D2447]">{al.text}</span>
                        </div>
                        <span className="shrink-0 text-[10px] font-semibold text-[#64748B]">{al.sub}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* 3. Bookings Distribution by Room Type Donut */}
            <RoomDistributionDonut
              isAr={isAr}
              counts={stats.roomCategoryCounts}
              total={bookings.filter((b) => b.status !== 'cancelled').length}
            />
          </div>
        </>
      )}

      {activeTab === 'hotel' && (
        <HotelManagementTab key={data?.provider?.id || 'hm'} isAr={isAr} providerCtx={providerCtx} profile={profile} onUpdated={refreshDashboard} notify={notify} />
      )}

      {activeTab === 'bookings' && (
        <HotelBookingsTab isAr={isAr} providerCtx={providerCtx} bookings={bookings} rooms={rooms} onUpdated={refreshDashboard} notify={notify} />
      )}

      {activeTab === 'rooms' && (
        <HotelRoomsTab isAr={isAr} providerCtx={providerCtx} rooms={rooms} onUpdated={refreshDashboard} notify={notify} />
      )}

      {activeTab === 'amenities' && (
        <HotelAmenitiesTab isAr={isAr} providerCtx={providerCtx} amenities={amenities} onUpdated={refreshDashboard} notify={notify} />
      )}

      {activeTab === 'reels' && (
        <ProviderReelsTab
          isAr={isAr}
          providerCtx={providerCtx}
          providerName={providerName}
          reels={reels}
          onUpdated={refreshDashboard}
          notify={notify}
          api={hotelProviderApi}
          defaults={{
            citySlug: 'cairo',
            cityNameAr: 'القاهرة',
            categoryAr: 'فنادق ومنتجعات',
            mediaKey: 'cairo',
            tagsAr: 'فنادق • إقامة فاخرة • منتجع • مسبح',
            estimatedBudgetEgp: 5500,
            bestTimeAr: 'طوال العام',
          }}
        />
      )}

      {activeTab === 'customers' && <HotelCustomersTab isAr={isAr} bookings={bookings} />}

      {activeTab === 'reviews' && (
        <HotelReviewsTab isAr={isAr} providerCtx={providerCtx} reviews={reviews} stats={stats} onUpdated={refreshDashboard} notify={notify} />
      )}

      {activeTab === 'reports' && (
        <HotelReportsTab isAr={isAr} stats={stats} bookings={bookings} rooms={rooms} />
      )}

      {activeTab === 'offers' && (
        <HotelOffersTab isAr={isAr} providerCtx={providerCtx} offers={offers} onUpdated={refreshDashboard} notify={notify} />
      )}

      {activeTab === 'settings' && (
        <HotelSettingsTab key={data?.provider?.id || 'hs'} isAr={isAr} providerCtx={providerCtx} settings={settings} onUpdated={refreshDashboard} notify={notify} />
      )}

      {activeTab === 'support' && (
        <ProviderSupportTab isAr={isAr} providerCtx={providerCtx} supportTickets={supportTickets} onUpdated={refreshDashboard} notify={notify} api={hotelProviderApi} />
      )}
    </ProviderDashboardShell>
  );
}
