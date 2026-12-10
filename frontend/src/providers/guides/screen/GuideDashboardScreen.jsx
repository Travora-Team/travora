import { useEffect, useState } from 'react';
import pyramidsImg from '../../../assets/section3/pyramids.webp';
import luxorImg from '../../../assets/section2/luxor.webp';
import cairoImg from '../../../assets/section2/cairo.webp';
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
import { guideProviderApi } from '../api/guideApi';
import {
  GuideBookingsTab,
  GuideScheduleTab,
  GuideToursTab,
} from '../components/GuideOperationsTabs';
import {
  GuideMessagesTab,
  GuideProfileTab,
  GuideReportsTab,
  GuideReviewsTab,
  GuideSettingsTab,
} from '../components/GuideBusinessTabs';

const TOUR_THUMBS = [pyramidsImg, cairoImg, luxorImg];

export function GuideDashboardScreen() {
  const { user } = useAuth();
  const { isAr } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [banner, setBanner] = useState({ msg: '', isErr: false });

  useEffect(() => {
    let active = true;
    guideProviderApi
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
      const res = await guideProviderApi.getDashboard({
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

  const handleShareProfile = () => {
    const shareUrl = `${window.location.origin}/destinations`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl).catch(() => {});
    }
    notify(isAr ? 'تم نسخ رابط ملفك المهني لمشاركته مع المسافرين!' : 'Guide profile link copied!');
  };

  const providerName =
    data?.provider?.name_ar || user?.providerName || (isAr ? 'مرشد ترافورا المعتمد' : 'Verified Travora Guide');
  const providerCtx = { providerId: data?.provider?.id || user?.providerId, userId: user?.id };
  const stats = data?.stats || {};
  const tours = data?.tours || [];
  const bookings = data?.bookings || [];
  const reels = data?.reels || [];
  const schedule = data?.schedule || [];
  const reviews = data?.reviews || [];
  const messages = data?.messages || [];
  const supportTickets = data?.supportTickets || [];
  const settings = data?.settings || {};
  const profile = data?.profile || {};

  const navItems = [
    { id: 'overview', icon: '⊞', labelAr: 'لوحة التحكم', labelEn: 'Dashboard' },
    { id: 'tours', icon: '📍', labelAr: 'جولاتي السياحية', labelEn: 'My Tours', badge: tours.length },
    { id: 'bookings', icon: '📅', labelAr: 'الحجوزات', labelEn: 'Bookings', badge: bookings.length },
    { id: 'reels', icon: '🎬', labelAr: 'الريلز', labelEn: 'Reels', badge: reels.length },
    { id: 'schedule', icon: '🕒', labelAr: 'الجدول الزمني', labelEn: 'Schedule', badge: schedule.length },
    { id: 'profile', icon: '👤', labelAr: 'ملفي المهني', labelEn: 'My Profile' },
    { id: 'reviews', icon: '⭐', labelAr: 'التقييمات والمراجعات', labelEn: 'Reviews', badge: reviews.length },
    { id: 'messages', icon: '🔔', labelAr: 'الرسائل والإشعارات', labelEn: 'Messages', badge: stats.unreadMessagesCount || 0 },
    { id: 'reports', icon: '📊', labelAr: 'التقارير والإحصائيات', labelEn: 'Reports & Analytics' },
    { id: 'settings', icon: '⚙️', labelAr: 'الإعدادات', labelEn: 'Settings' },
    { id: 'support', icon: '🎧', labelAr: 'الدعم والمساعدة', labelEn: 'Help & Support', badge: supportTickets.length },
  ];

  const upcomingBookings = bookings.filter((b) => b.status === 'confirmed' || b.status === 'pending').slice(0, 3);

  return (
    <ProviderDashboardShell
      providerName={providerName}
      roleSubtitleAr="مرشد سياحي معتمد"
      roleSubtitleEn="Verified Tour Guide"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onRefresh={refreshDashboard}
      loading={loading}
      notificationsCount={bookings.filter((b) => b.status === 'pending').length + (stats.unreadMessagesCount || 0)}
    >
      {/* Scenic Pyramids Banner matching the uploaded Tour Guide mockup */}
      <div className="relative overflow-hidden rounded-3xl border border-white/80 bg-white shadow-[0_12px_32px_rgba(13,36,71,0.06)] h-[132px] sm:h-[148px]">
        <img src={pyramidsImg} alt="" className="h-full w-full object-cover object-center" />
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
            <span>{isAr ? 'مرشد سياحي معتمد' : 'Verified Tour Guide'}</span>
          </span>
          <h1 className="text-lg sm:text-2xl font-black text-[#0D2447]">
            {isAr ? 'مرحباً بك في لوحة تحكم المرشد السياحي' : 'Welcome to Tour Guide Dashboard'}
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#4A6B94]">
            {isAr
              ? 'شارك خبراتك السياحية مع المسافرين حول العالم وأدر جولاتك وحجوزاتك بكل سهولة'
              : 'Share your expertise with travelers worldwide and manage your tours effortlessly'}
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
          {/* 4 Pastel-Icon KPI Cards matching the mockup */}
          <DashboardStatsStrip
            items={[
              {
                label: isAr ? 'إجمالي الأرباح' : 'Total Earnings',
                value: Number(stats.totalRevenueEgp || 0).toLocaleString(isAr ? 'ar-EG' : 'en-US'),
                unit: 'EGP',
                icon: '💰',
                bg: 'bg-[#FFF4E5]',
              },
              {
                label: isAr ? 'الجولات القادمة' : 'Upcoming Tours',
                value: stats.upcomingCount || 0,
                icon: '📅',
                bg: 'bg-[#E8F4FF]',
              },
              {
                label: isAr ? 'إجمالي الحجوزات' : 'Total Bookings',
                value: bookings.length,
                icon: '👥',
                bg: 'bg-[#E6FBF6]',
              },
              {
                label: isAr ? 'متوسط التقييم' : 'Average Rating',
                value: stats.avgRating || '—',
                icon: '⭐',
                bg: 'bg-[#F1ECFF]',
              },
            ]}
          />

          {/* Middle Row: Upcoming Tours Card + Tours Performance Area Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 rounded-3xl border border-[#E3EEF8] bg-white p-4 sm:p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)] flex flex-col justify-between">
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-black text-[#0D2447]">
                    📅 {isAr ? 'الجولات القادمة' : 'Upcoming Tours'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('bookings')}
                    className="text-[11px] font-extrabold text-[#0099FF] hover:underline cursor-pointer"
                  >
                    {isAr ? 'عرض الكل ←' : 'View All →'}
                  </button>
                </div>

                {upcomingBookings.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-6 text-center text-xs font-bold text-[#64748B]">
                    {isAr
                      ? 'لا توجد جولات قادمة حالياً. أضف جولاتك أو سجل أول حجز.'
                      : 'No upcoming tours yet.'}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {upcomingBookings.map((b, idx) => (
                      <div
                        key={b.id}
                        onClick={() => setActiveTab('bookings')}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-[#EEF4FA] bg-[#F8FBFF] p-2.5 hover:border-[#0099FF] transition cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={TOUR_THUMBS[idx % TOUR_THUMBS.length]}
                            alt=""
                            className="h-12 w-16 shrink-0 rounded-xl object-cover"
                          />
                          <div className="min-w-0">
                            <div className="truncate text-xs font-black text-[#0D2447]">{b.tourTitle}</div>
                            <div className="mt-0.5 truncate text-[10.5px] font-semibold text-[#64748B]">
                              {b.tourDate} • {b.tourTime || '09:00 صباحاً'}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${
                            b.status === 'pending'
                              ? 'bg-amber-50 border-amber-200 text-amber-700'
                              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          }`}
                        >
                          {b.status === 'pending' ? (isAr ? 'بانتظار التأكيد' : 'Pending') : (isAr ? 'مؤكدة' : 'Confirmed')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('tours')}
                className="mt-4 flex h-9 w-full items-center justify-center rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] text-xs font-extrabold text-[#0077CC] hover:bg-[#EEF8FF] cursor-pointer"
              >
                {isAr ? '+ إدارة وإضافة جولات سياحية ←' : '+ Manage Guided Tours →'}
              </button>
            </div>

            <div className="lg:col-span-7">
              <ProviderAreaChart
                titleAr="أداء الجولات السياحية"
                titleEn="Tours Performance"
                metricLabelAr="ج.م إجمالي الأرباح"
                metricLabelEn="EGP Total Earnings"
                totalValue={stats.totalRevenueEgp || 0}
              />
            </div>
          </div>

          {/* Bottom Row: Community Promo Card + Latest Bookings Table */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 relative overflow-hidden rounded-3xl border border-[#DCEBFA] bg-gradient-to-br from-[#DDF1FF] via-[#EAF6FF] to-[#CBE9FF] p-5 sm:p-6 shadow-[0_8px_24px_rgba(13,36,71,0.04)] flex flex-col justify-between">
              <div className="relative z-10">
                <span className="inline-flex rounded-full bg-white/85 px-3 py-1 text-[10.5px] font-black text-[#0077CC]">
                  ✈️ Travora Community
                </span>
                <h3 className="mt-3 text-lg font-black text-[#0D2447]">
                  {isAr ? 'انضم إلى مجتمع Travora' : 'Grow with Travora Community'}
                </h3>
                <p className="mt-1 text-xs font-semibold text-[#4A6B94] leading-relaxed">
                  {isAr
                    ? 'وسّع قاعدة عملائك واكتشف المزيد من الفرص السياحية عبر مشاركة ملفك المهني وفيديوهات الريلز.'
                    : 'Expand your reach and attract international travelers by sharing your verified profile.'}
                </p>
              </div>

              <div className="relative z-10 mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleShareProfile}
                  className="rounded-full bg-[#0D2447] px-4 py-2 text-xs font-black text-white shadow-sm hover:bg-[#133463] transition cursor-pointer"
                >
                  {isAr ? 'مشاركة ملفك الشخصي ←' : 'Share Your Profile →'}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('reels')}
                  className="rounded-full bg-white px-4 py-2 text-xs font-black text-[#0077CC] border border-[#BCE3FF] cursor-pointer"
                >
                  {isAr ? '🎬 نشر ريل' : '🎬 New Reel'}
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-3xl border border-[#E3EEF8] bg-white p-4 sm:p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-black text-[#0D2447]">
                  📋 {isAr ? 'أحدث الحجوزات' : 'Latest Bookings'}
                </h3>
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
                  {isAr ? 'لا توجد حجوزات جولات حالياً.' : 'No tour bookings yet.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                        <th className="py-2 text-start">#</th>
                        <th className="py-2 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
                        <th className="py-2 text-start">{isAr ? 'عدد الأشخاص' : 'Guests'}</th>
                        <th className="py-2 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                        <th className="py-2 text-end">{isAr ? 'الإجراءات' : 'Actions'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {bookings.slice(0, 5).map((b) => (
                        <tr key={b.id}>
                          <td className="py-2.5 font-mono font-bold text-[#0099FF]">{b.reference}</td>
                          <td className="py-2.5 font-semibold text-[#475569]">{b.tourDate}</td>
                          <td className="py-2.5 font-bold">{b.guestsCount} {isAr ? 'أشخاص' : 'pax'}</td>
                          <td className="py-2.5">
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${
                                b.status === 'pending'
                                  ? 'bg-amber-50 border-amber-200 text-amber-700'
                                  : b.status === 'cancelled'
                                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                                    : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              }`}
                            >
                              {b.status === 'pending' ? (isAr ? 'قيد الانتظار' : 'Pending') : b.status === 'cancelled' ? (isAr ? 'ملغي' : 'Cancelled') : (isAr ? 'مؤكدة' : 'Confirmed')}
                            </span>
                          </td>
                          <td className="py-2.5 text-end">
                            <button
                              type="button"
                              onClick={() => setActiveTab('bookings')}
                              className="rounded-full border border-[#DCEBFA] bg-[#F8FBFF] px-3 py-1 text-[10.5px] font-extrabold text-[#0077CC] hover:bg-[#EEF8FF] cursor-pointer"
                            >
                              {isAr ? 'عرض' : 'View'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {activeTab === 'tours' && (
        <GuideToursTab isAr={isAr} providerCtx={providerCtx} tours={tours} onUpdated={refreshDashboard} notify={notify} />
      )}

      {activeTab === 'bookings' && (
        <GuideBookingsTab isAr={isAr} providerCtx={providerCtx} bookings={bookings} tours={tours} onUpdated={refreshDashboard} notify={notify} />
      )}

      {activeTab === 'reels' && (
        <ProviderReelsTab
          isAr={isAr}
          providerCtx={providerCtx}
          providerName={providerName}
          reels={reels}
          onUpdated={refreshDashboard}
          notify={notify}
          api={guideProviderApi}
          defaults={{
            citySlug: 'giza',
            cityNameAr: 'الجيزة',
            categoryAr: 'آثار وحضارة',
            mediaKey: 'pyramids',
            tagsAr: 'آثار • مرشد سياحي • تاريخ • جولات',
            estimatedBudgetEgp: 2500,
            bestTimeAr: '09:00 صباحاً',
          }}
        />
      )}

      {activeTab === 'schedule' && (
        <GuideScheduleTab isAr={isAr} providerCtx={providerCtx} schedule={schedule} onUpdated={refreshDashboard} notify={notify} />
      )}

      {activeTab === 'profile' && (
        <GuideProfileTab key={data?.provider?.id || 'gp'} isAr={isAr} providerCtx={providerCtx} profile={profile} onUpdated={refreshDashboard} notify={notify} />
      )}

      {activeTab === 'reviews' && (
        <GuideReviewsTab isAr={isAr} providerCtx={providerCtx} reviews={reviews} stats={stats} onUpdated={refreshDashboard} notify={notify} />
      )}

      {activeTab === 'messages' && (
        <GuideMessagesTab isAr={isAr} providerCtx={providerCtx} messages={messages} onUpdated={refreshDashboard} notify={notify} />
      )}

      {activeTab === 'reports' && (
        <GuideReportsTab isAr={isAr} stats={stats} bookings={bookings} tours={tours} reels={reels} />
      )}

      {activeTab === 'settings' && (
        <GuideSettingsTab key={data?.provider?.id || 'gs'} isAr={isAr} providerCtx={providerCtx} settings={settings} onUpdated={refreshDashboard} notify={notify} />
      )}

      {activeTab === 'support' && (
        <ProviderSupportTab
          isAr={isAr}
          providerCtx={providerCtx}
          supportTickets={supportTickets}
          onUpdated={refreshDashboard}
          notify={notify}
          api={guideProviderApi}
        />
      )}
    </ProviderDashboardShell>
  );
}
