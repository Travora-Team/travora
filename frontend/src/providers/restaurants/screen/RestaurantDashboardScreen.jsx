import { useEffect, useState } from 'react';
import nileDinnerImg from '../../../assets/section3/nile-dinner.webp';
import { useAuth } from '../../../shared/context/AuthContext';
import { useLanguage } from '../../../shared/context/LanguageContext';
import {
  ProviderAreaChart,
  ProviderDashboardShell,
} from '../../../shared/components/ProviderDashboardShell';
import {
  ProviderReelsTab,
  ProviderSupportTab,
} from '../../../shared/components/ProviderSharedTabs';
import { restaurantProviderApi } from '../api/restaurantApi';
import {
  RestaurantMenuTab,
  RestaurantReservationsTab,
} from '../components/RestaurantOperationsTabs';
import {
  RestaurantOffersTab,
  RestaurantProfileTab,
  RestaurantReportsTab,
  RestaurantReviewsTab,
  RestaurantSettingsTab,
} from '../components/RestaurantBusinessTabs';

export function RestaurantDashboardScreen() {
  const { user } = useAuth();
  const { isAr } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [banner, setBanner] = useState({ msg: '', isErr: false });

  useEffect(() => {
    let active = true;
    restaurantProviderApi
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
      const res = await restaurantProviderApi.getDashboard({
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
    setTimeout(() => setBanner((b) => (b.msg === msg ? { msg: '', isErr: false } : b)), 5000);
  };

  const providerName =
    data?.provider?.name_ar || user?.providerName || (isAr ? 'مطعم شريك ترافورا' : 'Travora Dining Partner');
  const providerCtx = { providerId: data?.provider?.id || user?.providerId, userId: user?.id };
  const stats = data?.stats || {};
  const menuItems = data?.menuItems || [];
  const reservations = data?.reservations || [];
  const reels = data?.reels || [];
  const offers = data?.offers || [];
  const reviews = data?.reviews || [];
  const supportTickets = data?.supportTickets || [];
  const settings = data?.settings || {};
  const profile = data?.profile || {};
  const restaurant = data?.restaurants?.[0];

  const navItems = [
    { id: 'overview', icon: '⊞', labelAr: 'لوحة التحكم', labelEn: 'Dashboard' },
    { id: 'menu', icon: '🍽️', labelAr: 'قائمة الطعام', labelEn: 'Menu', badge: menuItems.length },
    { id: 'reservations', icon: '📅', labelAr: 'الطلبات والحجوزات', labelEn: 'Reservations', badge: reservations.length },
    { id: 'reels', icon: '🎬', labelAr: 'الريلز', labelEn: 'Reels Studio', badge: reels.length },
    { id: 'reviews', icon: '⭐', labelAr: 'العملاء والتقييمات', labelEn: 'Customers & Reviews', badge: reviews.length },
    { id: 'offers', icon: '🏷️', labelAr: 'العروض والخصومات', labelEn: 'Offers & Discounts', badge: offers.filter((o) => o.active).length },
    { id: 'reports', icon: '📊', labelAr: 'التقارير والإحصائيات', labelEn: 'Reports & Analytics' },
    { id: 'profile', icon: '🏪', labelAr: 'الملف التعريفي', labelEn: 'Restaurant Profile' },
    { id: 'settings', icon: '⚙️', labelAr: 'الإعدادات', labelEn: 'Settings' },
    { id: 'support', icon: '🎧', labelAr: 'المساعدة والدعم', labelEn: 'Help & Support', badge: supportTickets.length },
  ];

  const statusMeta =
    settings.operationalStatus === 'closed'
      ? { ar: 'مغلق مؤقتاً', en: 'Closed', cls: 'bg-rose-50 border-rose-200 text-rose-700' }
      : settings.operationalStatus === 'busy'
        ? { ar: 'مزدحم حالياً', en: 'Busy', cls: 'bg-amber-50 border-amber-200 text-amber-700' }
        : { ar: 'نشط ومفتوح', en: 'Active & Open', cls: 'bg-emerald-50 border-emerald-200 text-emerald-700' };

  return (
    <ProviderDashboardShell
      providerName={providerName}
      roleSubtitleAr="شريك خدمة — مطاعم"
      roleSubtitleEn="Partner — Commercial Restaurant"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onRefresh={refreshDashboard}
      loading={loading}
      notificationsCount={reservations.filter((r) => r.status === 'pending').length || reservations.length}
    >
      {/* Scenic Nile Restaurant Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-white/80 bg-white shadow-[0_12px_32px_rgba(13,36,71,0.06)] h-[132px] sm:h-[144px]">
        <img src={nileDinnerImg} alt="" className="h-full w-full object-cover object-center" />
        <div
          className={`absolute inset-0 ${
            isAr
              ? 'bg-gradient-to-l from-[#EAF4FD]/95 via-[#EAF4FD]/80 to-transparent'
              : 'bg-gradient-to-r from-[#EAF4FD]/95 via-[#EAF4FD]/80 to-transparent'
          }`}
        />
        <div className="relative z-10 flex h-full flex-col justify-center px-5 sm:px-7">
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white/95 px-3 py-0.5 text-[10.5px] font-black text-emerald-700 shadow-2xs">
              <span>✓</span>
              <span>{isAr ? 'شريك خدمة معتمد' : 'Verified Partner'}</span>
            </span>
            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10.5px] font-extrabold ${statusMeta.cls}`}>
              ● {isAr ? statusMeta.ar : statusMeta.en}
            </span>
          </div>
          <h1 className="text-lg sm:text-2xl font-black text-[#0D2447]">
            {isAr ? `لوحة تحكم المطاعم — ${providerName}` : `Restaurant Dashboard — ${providerName}`}
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#4A6B94]">
            {isAr
              ? 'إدارة متكاملة لقائمة الطعام، الحجوزات، الريلز، العروض، التقييمات، والتقارير التجارية'
              : 'Complete commercial suite for menus, reservations, reels, offers, reviews, and analytics'}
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
          {/* 4 Pastel-Icon KPI Cards */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5">
            <div className="flex items-center justify-between rounded-2xl border border-[#E3EEF8] bg-white p-4 shadow-[0_6px_20px_rgba(13,36,71,0.04)]">
              <div>
                <p className="text-xl sm:text-2xl font-black text-[#0D2447]">
                  {Number(stats.totalRevenueEgp || 0).toLocaleString(isAr ? 'ar-EG' : 'en-US')}{' '}
                  <span className="text-xs font-bold text-[#64748B]">EGP</span>
                </p>
                <p className="mt-0.5 text-xs font-bold text-[#64748B]">
                  {isAr ? 'إجمالي الإيرادات' : 'Total Revenue'}
                </p>
              </div>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#FFF4E5] text-xl">
                💰
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-[#E3EEF8] bg-white p-4 shadow-[0_6px_20px_rgba(13,36,71,0.04)]">
              <div>
                <p className="text-xl sm:text-2xl font-black text-[#0D2447]">{reservations.length}</p>
                <p className="mt-0.5 text-xs font-bold text-[#64748B]">
                  {isAr ? 'حجوزات الطاولات' : 'Table Reservations'}
                </p>
              </div>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E8F4FF] text-xl">
                📅
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-[#E3EEF8] bg-white p-4 shadow-[0_6px_20px_rgba(13,36,71,0.04)]">
              <div>
                <p className="text-xl sm:text-2xl font-black text-[#0D2447]">{reels.length}</p>
                <p className="mt-0.5 text-xs font-bold text-[#64748B]">
                  {isAr ? 'الريلز الترويجية' : 'Promo Reels'}
                </p>
              </div>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E6FBF6] text-xl">
                🎬
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-[#E3EEF8] bg-white p-4 shadow-[0_6px_20px_rgba(13,36,71,0.04)]">
              <div>
                <p className="text-xl sm:text-2xl font-black text-[#0D2447]">
                  {stats.avgRating || '—'}
                </p>
                <p className="mt-0.5 text-xs font-bold text-[#64748B]">
                  {isAr ? 'متوسط التقييمات' : 'Average Rating'}
                </p>
              </div>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F1ECFF] text-xl">
                ⭐
              </div>
            </div>
          </div>

          {/* Middle Row: Restaurant Profile Card + Area Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 rounded-3xl border border-[#E3EEF8] bg-white p-4 sm:p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)] flex flex-col justify-between">
              <div className="flex items-start gap-3.5">
                <img
                  src={nileDinnerImg}
                  alt={providerName}
                  className="h-24 w-24 shrink-0 rounded-2xl object-cover shadow-sm"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h2 className="truncate text-base font-black text-[#0D2447]">{providerName}</h2>
                    <span className="text-xs text-[#0099FF]">✔</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-xs font-black text-[#FF8A00]">
                      ★ {stats.avgRating || '—'}
                    </span>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${statusMeta.cls}`}>
                      ● {isAr ? statusMeta.ar : statusMeta.en}
                    </span>
                  </div>
                  <p className="mt-2 text-[11px] font-semibold text-[#64748B]">
                    📍 {profile.addressAr || restaurant?.address_ar || (isAr ? 'مصر' : 'Egypt')}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-[#64748B]">
                    🕒 {profile.openingHours || stats.openingHours || (isAr ? '12:00 ظهراً - 01:00 صباحاً' : '12:00 PM - 01:00 AM')}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className="mt-4 flex h-9 w-full items-center justify-center rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] text-xs font-extrabold text-[#0077CC] hover:bg-[#EEF8FF] cursor-pointer"
              >
                {isAr ? 'عرض وتعديل الملف الكامل ←' : 'Edit Full Profile →'}
              </button>
            </div>

            <div className="lg:col-span-7">
              <ProviderAreaChart
                titleAr="أداء المطعم خلال الفترة"
                titleEn="Restaurant Performance"
                metricLabelAr="ج.م إجمالي الإيرادات"
                metricLabelEn="EGP Total Revenue"
                totalValue={stats.totalRevenueEgp || 0}
              />
            </div>
          </div>

          {/* Bottom Row: Latest Reservations Table + Quick Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 rounded-3xl border border-[#E3EEF8] bg-white p-4 sm:p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-black text-[#0D2447]">
                  📋 {isAr ? 'أحدث الحجوزات' : 'Latest Reservations'}
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('reservations')}
                  className="text-[11px] font-extrabold text-[#0099FF] hover:underline cursor-pointer"
                >
                  {isAr ? 'عرض الكل ←' : 'View All →'}
                </button>
              </div>

              {reservations.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-6 text-center text-xs font-bold text-[#64748B]">
                  {isAr
                    ? 'لا توجد حجوزات طاولات حالياً. يمكنك تسجيل حجز هاتفي أو انتظار حجوزات المسافرين.'
                    : 'No table reservations yet.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                        <th className="py-2 text-start">#</th>
                        <th className="py-2 text-start">{isAr ? 'العميل' : 'Guest'}</th>
                        <th className="py-2 text-start">{isAr ? 'الموعد' : 'Time'}</th>
                        <th className="py-2 text-start">{isAr ? 'الأشخاص' : 'Guests'}</th>
                        <th className="py-2 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {reservations.slice(0, 5).map((r) => (
                        <tr key={r.id}>
                          <td className="py-2.5 font-mono font-bold text-[#0099FF]">{r.reference}</td>
                          <td className="py-2.5 font-black text-[#0D2447]">{r.guestName}</td>
                          <td className="py-2.5 text-[#64748B]">{r.reservationTime}</td>
                          <td className="py-2.5 font-bold">{r.guestsCount}</td>
                          <td className="py-2.5">
                            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700">
                              {r.status === 'cancelled'
                                ? isAr ? 'ملغي' : 'Cancelled'
                                : r.status === 'pending'
                                  ? isAr ? 'انتظار' : 'Pending'
                                  : isAr ? 'مؤكد' : 'Confirmed'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between gap-3 rounded-3xl border border-[#E3EEF8] bg-white p-4 sm:p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
              <div>
                <h3 className="mb-3 text-sm font-black text-[#0D2447]">
                  ⚡ {isAr ? 'إجراءات سريعة' : 'Quick Actions'}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { icon: '🎬', ar: 'نشر ريل', en: 'New Reel', tab: 'reels' },
                    { icon: '🍽️', ar: 'إدارة القائمة', en: 'Menu', tab: 'menu' },
                    { icon: '🏷️', ar: 'إضافة عرض', en: 'Add Offer', tab: 'offers' },
                    { icon: '📊', ar: 'التقارير', en: 'Reports', tab: 'reports' },
                  ].map((act) => (
                    <button
                      key={act.ar}
                      type="button"
                      onClick={() => setActiveTab(act.tab)}
                      className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#E3EEF8] bg-[#F8FBFF] py-3 px-2 text-center transition hover:border-[#0099FF] hover:bg-[#EEF8FF] cursor-pointer"
                    >
                      <span className="text-lg">{act.icon}</span>
                      <span className="text-[11px] font-extrabold text-[#0D2447]">
                        {isAr ? act.ar : act.en}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-l from-[#00C4FF] to-[#007BFF] p-3.5 text-white shadow-sm">
                <div className="text-xs font-extrabold">
                  {isAr ? 'مع Travora .. ضاعف حجوزاتك بالريلز والعروض ✈️' : 'Boost bookings with Reels & Offers ✈️'}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('reels')}
                  className="shrink-0 rounded-full bg-white px-3 py-1.5 text-[11px] font-black text-[#007BFF] cursor-pointer"
                >
                  {isAr ? '+ نشر ريل' : '+ New Reel'}
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === 'menu' && (
        <RestaurantMenuTab
          isAr={isAr}
          providerCtx={providerCtx}
          menuItems={menuItems}
          onUpdated={refreshDashboard}
          notify={notify}
        />
      )}

      {activeTab === 'reservations' && (
        <RestaurantReservationsTab
          isAr={isAr}
          providerCtx={providerCtx}
          reservations={reservations}
          onUpdated={refreshDashboard}
          notify={notify}
        />
      )}

      {activeTab === 'reels' && (
        <ProviderReelsTab
          isAr={isAr}
          providerCtx={providerCtx}
          providerName={providerName}
          reels={reels}
          onUpdated={refreshDashboard}
          notify={notify}
          api={restaurantProviderApi}
          defaults={{
            citySlug: 'cairo',
            cityNameAr: 'القاهرة',
            categoryAr: 'فخامة وضيافة',
            mediaKey: 'nile-dinner',
            tagsAr: 'مطاعم • عشاء فاخر • ضيافة • النيل',
            estimatedBudgetEgp: 1200,
            bestTimeAr: '08:00 مساءً — أجواء العشاء',
          }}
        />
      )}

      {activeTab === 'reviews' && (
        <RestaurantReviewsTab
          isAr={isAr}
          providerCtx={providerCtx}
          reservations={reservations}
          reviews={reviews}
          stats={stats}
          onUpdated={refreshDashboard}
          notify={notify}
        />
      )}

      {activeTab === 'offers' && (
        <RestaurantOffersTab
          isAr={isAr}
          providerCtx={providerCtx}
          offers={offers}
          onUpdated={refreshDashboard}
          notify={notify}
        />
      )}

      {activeTab === 'reports' && (
        <RestaurantReportsTab
          isAr={isAr}
          stats={stats}
          reservations={reservations}
          menuItems={menuItems}
          reels={reels}
        />
      )}

      {activeTab === 'profile' && (
        <RestaurantProfileTab
          key={data?.provider?.id || 'profile'}
          isAr={isAr}
          providerCtx={providerCtx}
          profile={profile}
          onUpdated={refreshDashboard}
          notify={notify}
        />
      )}

      {activeTab === 'settings' && (
        <RestaurantSettingsTab
          key={data?.provider?.id || 'settings'}
          isAr={isAr}
          providerCtx={providerCtx}
          settings={settings}
          onUpdated={refreshDashboard}
          notify={notify}
        />
      )}

      {activeTab === 'support' && (
        <ProviderSupportTab
          isAr={isAr}
          providerCtx={providerCtx}
          supportTickets={supportTickets}
          onUpdated={refreshDashboard}
          notify={notify}
          api={restaurantProviderApi}
        />
      )}
    </ProviderDashboardShell>
  );
}
