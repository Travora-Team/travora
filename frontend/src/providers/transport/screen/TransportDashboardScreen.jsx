import { useEffect, useState } from 'react';
import transportImg from '../../../assets/section4/transport.webp';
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
import { transportProviderApi } from '../api/transportApi';
import {
  TransportBookingsTab,
  TransportCustomersTab,
  TransportFleetTab,
  TransportPayoutsTab,
  TransportReportsTab,
  TransportRoutesTab,
  TransportSettingsTab,
} from '../components/TransportTabs';

const SUBTYPES = [
  { id: 'transport_company', ar: 'شركة نقل سياحي', en: 'Transport Company' },
  { id: 'car_owner', ar: 'مالك سيارة خاصة', en: 'Private Car Owner' },
  { id: 'car_rental', ar: 'تأجير سيارات', en: 'Car Rental' },
];

function VehicleDistributionDonut({ isAr, counts = {}, total = 0 }) {
  const sedan = Number(counts.sedan) || 0;
  const van = Number(counts.van) || 0;
  const bus = Number(counts.bus) || 0;
  const sum = sedan + van + bus || 1;
  const r = 42;
  const circ = 2 * Math.PI * r;
  const seg1 = (sedan / sum) * circ;
  const seg2 = (van / sum) * circ;
  const seg3 = (bus / sum) * circ;

  return (
    <div className="rounded-3xl border border-[#E3EEF8] bg-white p-4 sm:p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)] flex flex-col justify-between">
      <h3 className="text-sm font-black text-[#0D2447]">
        {isAr ? 'توزيع الحجوزات حسب نوع المركبة' : 'Bookings by Vehicle Type'}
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
            <span className="text-[10px] font-bold text-[#64748B]">{isAr ? 'رحلة' : 'trips'}</span>
          </div>
        </div>

        <div className="flex-1 space-y-2 text-xs">
          {[
            { color: 'bg-[#0099FF]', ar: 'سيارات سيدان', en: 'Sedan', val: sedan },
            { color: 'bg-[#00C8A8]', ar: 'ميني فان', en: 'Minivan', val: van },
            { color: 'bg-[#9B51E0]', ar: 'باص سياحي', en: 'Tourist Bus', val: bus },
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

export function TransportDashboardScreen() {
  const { user } = useAuth();
  const { isAr } = useLanguage();
  const [data, setData] = useState(null);
  const [subtype, setSubtype] = useState('transport_company');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [banner, setBanner] = useState({ msg: '', isErr: false });

  useEffect(() => {
    let active = true;
    transportProviderApi
      .getDashboard({ providerId: user?.providerId, userId: user?.id, subtype })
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
  }, [user, subtype]);

  const refreshDashboard = async () => {
    setLoading(true);
    try {
      const res = await transportProviderApi.getDashboard({
        providerId: user?.providerId,
        userId: user?.id,
        subtype,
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
    data?.provider?.name_ar || user?.providerName || (isAr ? 'شركة النقل السياحي' : 'Tourism Transport Partner');
  const providerCtx = { providerId: data?.provider?.id || user?.providerId, userId: user?.id };
  const stats = data?.stats || {};
  const fleet = data?.fleet || [];
  const bookings = data?.bookings || [];
  const routes = data?.routes || [];
  const reels = data?.reels || [];
  const payouts = data?.payouts || [];
  const supportTickets = data?.supportTickets || [];
  const settings = data?.settings || {};

  const navItems = [
    { id: 'overview', icon: '⊞', labelAr: 'لوحة التحكم', labelEn: 'Dashboard' },
    { id: 'bookings', icon: '📅', labelAr: 'إدارة الحجوزات', labelEn: 'Bookings', badge: bookings.length },
    { id: 'fleet', icon: '🚐', labelAr: 'أسطول المركبات', labelEn: 'Vehicle Fleet', badge: fleet.length },
    { id: 'routes', icon: '📍', labelAr: 'الرحلات والجولات', labelEn: 'Routes & Trips', badge: routes.length },
    { id: 'reels', icon: '🎬', labelAr: 'الريلز', labelEn: 'Reels', badge: reels.length },
    { id: 'customers', icon: '👥', labelAr: 'العملاء', labelEn: 'Customers' },
    { id: 'reports', icon: '📊', labelAr: 'التقارير والإحصائيات', labelEn: 'Reports & Analytics' },
    { id: 'payouts', icon: '💳', labelAr: 'المدفوعات', labelEn: 'Payouts' },
    { id: 'settings', icon: '⚙️', labelAr: 'الإعدادات', labelEn: 'Settings' },
    { id: 'support', icon: '🎧', labelAr: 'الدعم والمساعدة', labelEn: 'Help & Support', badge: stats.openSupportCount || 0 },
  ];

  return (
    <ProviderDashboardShell
      providerName={providerName}
      roleSubtitleAr="شركة النقل السياحي"
      roleSubtitleEn="Tourism Transport Partner"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onRefresh={refreshDashboard}
      loading={loading}
      notificationsCount={bookings.filter((b) => b.status === 'pending').length + (stats.openSupportCount || 0)}
    >
      {/* Scenic Transport Banner matching the uploaded mockup */}
      <div className="relative overflow-hidden rounded-3xl border border-white/80 bg-white shadow-[0_12px_32px_rgba(13,36,71,0.06)] min-h-[144px]">
        <img src={transportImg} alt="" className="absolute inset-0 h-full w-full object-cover object-center" />
        <div
          className={`absolute inset-0 ${
            isAr
              ? 'bg-gradient-to-l from-[#EAF4FD]/95 via-[#EAF4FD]/85 to-transparent'
              : 'bg-gradient-to-r from-[#EAF4FD]/95 via-[#EAF4FD]/85 to-transparent'
          }`}
        />
        <div className="relative z-10 flex h-full flex-col justify-center px-5 py-4 sm:px-7">
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white/95 px-3 py-0.5 text-[10.5px] font-black text-emerald-700 shadow-2xs">
              <span>✓</span>
              <span>{isAr ? 'شريك نقل سياحي معتمد' : 'Verified Transport Partner'}</span>
            </span>
            <div className="flex flex-wrap gap-1">
              {SUBTYPES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSubtype(s.id)}
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold transition cursor-pointer ${
                    subtype === s.id
                      ? 'bg-[#0099FF] text-white'
                      : 'bg-white/80 text-[#475569] hover:bg-white'
                  }`}
                >
                  {isAr ? s.ar : s.en}
                </button>
              ))}
            </div>
          </div>
          <h1 className="text-lg sm:text-2xl font-black text-[#0D2447]">
            {isAr ? 'مرحباً بك في لوحة تحكم النقل السياحي' : 'Welcome to Tourism Transport Dashboard'}
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#4A6B94]">
            {isAr
              ? 'إدارة أسطولك وخدمات النقل السياحي والحجوزات والمدفوعات بكل سهولة واحترافية'
              : 'Manage your vehicle fleet, transfers, bookings, and payouts effortlessly'}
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
                label: isAr ? 'إجمالي الإيرادات' : 'Total Revenue',
                value: Number(stats.totalRevenueEgp || 0).toLocaleString(isAr ? 'ar-EG' : 'en-US'),
                unit: 'EGP',
                icon: '💰',
                bg: 'bg-[#FFF4E5]',
              },
              {
                label: isAr ? 'حجوزات نشطة' : 'Active Bookings',
                value: stats.activeBookingsCount || 0,
                icon: '📅',
                bg: 'bg-[#E8F4FF]',
              },
              {
                label: isAr ? 'رحلة مكتملة' : 'Completed Trips',
                value: stats.completedTripsCount || 0,
                icon: '🚐',
                bg: 'bg-[#E6FBF6]',
              },
              {
                label: isAr ? 'طلبات دعم جديدة' : 'Support Requests',
                value: stats.openSupportCount || 0,
                icon: '🎧',
                bg: 'bg-[#F1ECFF]',
              },
            ]}
          />

          {/* Middle Row: Latest Bookings List + Business Performance Area Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 rounded-3xl border border-[#E3EEF8] bg-white p-4 sm:p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)] flex flex-col justify-between">
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-black text-[#0D2447]">
                    🛡️ {isAr ? 'أحدث الحجوزات' : 'Latest Bookings'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('bookings')}
                    className="text-[11px] font-extrabold text-[#0099FF] hover:underline cursor-pointer"
                  >
                    {isAr ? 'عرض الكل ←' : 'View All →'}
                  </button>
                </div>

                {bookings.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-6 text-center text-xs font-bold text-[#64748B]">
                    {isAr ? 'لا توجد حجوزات نقل حالياً.' : 'No bookings yet.'}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {bookings.slice(0, 4).map((b) => (
                      <div
                        key={b.id}
                        onClick={() => setActiveTab('bookings')}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-[#EEF4FA] bg-[#F8FBFF] px-3 py-2.5 hover:border-[#0099FF] transition cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-black text-[#0D2447]">{b.vehicleName}</div>
                          <div className="truncate text-[10.5px] text-[#64748B]">{b.tripDate} • {b.customerName}</div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${
                            b.status === 'pending'
                              ? 'bg-sky-50 border-sky-200 text-sky-700'
                              : b.status === 'cancelled'
                                ? 'bg-amber-50 border-amber-200 text-amber-700'
                                : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          }`}
                        >
                          {b.status === 'pending' ? (isAr ? 'قيد الانتظار' : 'Pending') : b.status === 'cancelled' ? (isAr ? 'معلقة' : 'Paused') : (isAr ? 'مؤكدة' : 'Confirmed')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('bookings')}
                className="mt-4 flex h-9 w-full items-center justify-center rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] text-xs font-extrabold text-[#0077CC] hover:bg-[#EEF8FF] cursor-pointer"
              >
                {isAr ? '+ إدارة وتسجيل حجوزات النقل ←' : '+ Manage Transport Bookings →'}
              </button>
            </div>

            <div className="lg:col-span-7">
              <ProviderAreaChart
                titleAr="أداء الأعمال"
                titleEn="Business Performance"
                metricLabelAr="ج.م إجمالي الإيرادات"
                metricLabelEn="EGP Revenue"
                totalValue={stats.totalRevenueEgp || 0}
              />
            </div>
          </div>

          {/* Bottom Row (3 cards matching the uploaded Transport mockup!) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* 1. Expand Services Promo Card */}
            <div className="relative overflow-hidden rounded-3xl border border-[#DCEBFA] bg-gradient-to-br from-[#DDF1FF] via-[#EAF6FF] to-[#CBE9FF] p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)] flex flex-col justify-between">
              <div>
                <h3 className="text-base font-black text-[#0D2447]">
                  📍 {isAr ? 'وسّع نطاق خدماتك' : 'Expand Your Reach'}
                </h3>
                <p className="mt-1 text-xs font-semibold text-[#4A6B94] leading-relaxed">
                  {isAr
                    ? 'أضف خطوط توصيل جديدة وفيديوهات ريلز لأسطولك لاستقبال المزيد من حجوزات المسافرين.'
                    : 'Add new transfer routes and fleet reels to receive more bookings.'}
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('routes')}
                  className="rounded-full bg-[#0D2447] px-4 py-2 text-xs font-black text-white shadow-sm hover:bg-[#133463] cursor-pointer"
                >
                  {isAr ? 'عرض الفرص المتاحة ←' : 'Explore Routes →'}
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

            {/* 2. Vehicle Fleet Card */}
            <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)] flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-[#0D2447]">{isAr ? 'أسطول المركبات' : 'Vehicle Fleet'}</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('fleet')}
                  className="text-[11px] font-extrabold text-[#0099FF] hover:underline cursor-pointer"
                >
                  {isAr ? 'إدارة الأسطول ←' : 'Manage Fleet →'}
                </button>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-3xl font-black text-[#0D2447]">{stats.availableVehiclesCount || 0}</div>
                  <div className="mt-1 inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700">
                    <span>●</span>
                    <span>{isAr ? 'مركبة متاحة' : 'Vehicles Ready'}</span>
                  </div>
                </div>
                <img
                  src={transportImg}
                  alt="Fleet"
                  className="h-20 w-32 rounded-2xl object-cover shadow-xs"
                />
              </div>
            </div>

            {/* 3. Bookings Distribution Donut Chart */}
            <VehicleDistributionDonut
              isAr={isAr}
              counts={stats.categoryCounts}
              total={bookings.filter((b) => b.status !== 'cancelled').length}
            />
          </div>
        </>
      )}

      {activeTab === 'bookings' && (
        <TransportBookingsTab isAr={isAr} providerCtx={providerCtx} bookings={bookings} fleet={fleet} onUpdated={refreshDashboard} notify={notify} />
      )}

      {activeTab === 'fleet' && (
        <TransportFleetTab isAr={isAr} providerCtx={providerCtx} fleet={fleet} onUpdated={refreshDashboard} notify={notify} />
      )}

      {activeTab === 'routes' && (
        <TransportRoutesTab isAr={isAr} providerCtx={providerCtx} routes={routes} onUpdated={refreshDashboard} notify={notify} />
      )}

      {activeTab === 'reels' && (
        <ProviderReelsTab
          isAr={isAr}
          providerCtx={providerCtx}
          providerName={providerName}
          reels={reels}
          onUpdated={refreshDashboard}
          notify={notify}
          api={transportProviderApi}
          defaults={{
            citySlug: 'cairo',
            cityNameAr: 'القاهرة',
            categoryAr: 'نقل وسيارات',
            mediaKey: 'cairo',
            tagsAr: 'نقل سياحي • ليموزين • مطار • سيارات VIP',
            estimatedBudgetEgp: 1800,
            bestTimeAr: 'متاح 24/7',
          }}
        />
      )}

      {activeTab === 'customers' && <TransportCustomersTab isAr={isAr} bookings={bookings} />}

      {activeTab === 'reports' && (
        <TransportReportsTab isAr={isAr} stats={stats} bookings={bookings} fleet={fleet} routes={routes} />
      )}

      {activeTab === 'payouts' && (
        <TransportPayoutsTab isAr={isAr} providerCtx={providerCtx} payouts={payouts} stats={stats} onUpdated={refreshDashboard} notify={notify} />
      )}

      {activeTab === 'settings' && (
        <TransportSettingsTab key={data?.provider?.id || 'ts'} isAr={isAr} providerCtx={providerCtx} settings={settings} onUpdated={refreshDashboard} notify={notify} />
      )}

      {activeTab === 'support' && (
        <ProviderSupportTab isAr={isAr} providerCtx={providerCtx} supportTickets={supportTickets} onUpdated={refreshDashboard} notify={notify} api={transportProviderApi} />
      )}
    </ProviderDashboardShell>
  );
}
