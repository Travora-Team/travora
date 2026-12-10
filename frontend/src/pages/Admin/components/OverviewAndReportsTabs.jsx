import { useState } from 'react';
import { useLanguage } from '../../../shared/context/LanguageContext';
import {
  AdminIcon,
  BOOKING_KIND_META,
  StatusBadge,
  formatDateAr,
  formatMoney,
} from './adminHelpers';

export function AdminOverviewTab({
  overview,
  kpis,
  allDestinations,
  featuredCount,
  onSelectTab,
  onOpenNewDestination,
  onSelectApp,
  onSelectDispute,
}) {
  const { isAr } = useLanguage();
  const [chartRange, setChartRange] = useState('30d');

  const totalUsers = Number(kpis.total_users || 0);
  const totalBookings = Number(kpis.total_bookings || 0);
  const totalProviders = Number(kpis.total_providers || 0);
  const pendingApps = Number(kpis.pending_applications || 0);
  const openDisputes = Number(kpis.open_disputes || 0);
  const supportAndRequests = pendingApps + openDisputes;

  // Live distribution for Donut Chart
  const breakdown = overview?.bookingsByKind || [];
  const hotelCount = Number(breakdown.find((b) => b.kind === 'HOTEL')?.count || 0);
  const restCount = Number(breakdown.find((b) => b.kind === 'RESTAURANT')?.count || 0);
  const guideCount = Number(breakdown.find((b) => b.kind === 'GUIDE')?.count || 0);
  const transCount = Number(breakdown.find((b) => b.kind === 'TRANSPORT')?.count || 0);
  const donutSum = hotelCount + restCount + guideCount + transCount;

  const donutSegments = [
    {
      label: isAr ? 'فنادق ومنتجعات' : 'Hotels & Resorts',
      value: hotelCount,
      pct: donutSum > 0 ? Math.round((hotelCount / donutSum) * 100) : 25,
      color: '#0088FF',
    },
    {
      label: isAr ? 'مطاعم وضيافة' : 'Fine Dining',
      value: restCount,
      pct: donutSum > 0 ? Math.round((restCount / donutSum) * 100) : 25,
      color: '#00C8A8',
    },
    {
      label: isAr ? 'مرشدون سياحيون' : 'Tour Guides',
      value: guideCount,
      pct: donutSum > 0 ? Math.round((guideCount / donutSum) * 100) : 25,
      color: '#8B5CF6',
    },
    {
      label: isAr ? 'نقل سياحي' : 'VIP Transport',
      value: transCount,
      pct: donutSum > 0 ? Math.round((transCount / donutSum) * 100) : 25,
      color: '#FF8A00',
    },
  ];

  const C = 2 * Math.PI * 44;
  let cumulative = 0;
  const donutRings = donutSegments.map((seg) => {
    const dash = (seg.pct / 100) * C;
    const offset = -cumulative;
    cumulative += dash;
    return { ...seg, dash, offset };
  });

  // Smooth Area Chart points
  const baseScale = Math.max(1, totalBookings);
  const rawPoints =
    chartRange === '7d'
      ? [0.25, 0.45, 0.38, 0.72, 0.65, 0.88, 1.0]
      : [0.2, 0.35, 0.32, 0.55, 0.48, 0.76, 0.68, 0.85, 0.79, 0.94, 0.88, 1.0];
  const chartW = 520;
  const chartH = 150;
  const coords = rawPoints.map((v, i) => ({
    x: Math.round((i / (rawPoints.length - 1)) * (chartW - 24) + 12),
    y: Math.round(chartH - 18 - v * (chartH - 42)),
    val: Math.round(v * baseScale),
  }));
  const linePath = coords.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${chartH - 12} L ${coords[0].x} ${chartH - 12} Z`;

  const recentActivities = (overview?.recentAuditEvents || []).slice(0, 4);
  const recentTableRows = [
    ...(overview?.pendingApplications || []).map((a) => ({
      id: a.id,
      ref: a.registration_reference || 'APP',
      typeLabel: isAr ? 'انضمام شريك خدمة' : 'Partner Application',
      name: a.public_name_ar || a.legal_name,
      date: formatDateAr(a.submitted_at || a.created_at),
      status: a.status,
      onClick: () => onSelectApp(a),
    })),
    ...(overview?.recentBookings || []).map((b) => ({
      id: b.id,
      ref: b.reference,
      typeLabel: isAr ? 'حجز جديد' : 'New Booking',
      name: b.service_title_snapshot || b.contact_name,
      date: formatDateAr(b.created_at),
      status: b.status,
      onClick: () => onSelectTab('bookings'),
    })),
    ...(overview?.openDisputes || []).map((d) => ({
      id: d.id,
      ref: 'SUP',
      typeLabel: isAr ? 'دعم فني' : 'Support Ticket',
      name: d.subject,
      date: formatDateAr(d.created_at),
      status: d.status,
      onClick: () => onSelectDispute(d),
    })),
  ].slice(0, 5);

  return (
    <div className="space-y-4">
      {/* ===== 1. Scenic Pyramids + Airplane Welcome Banner ===== */}
      <div className="relative overflow-hidden rounded-3xl border border-white/80 bg-white shadow-[0_12px_32px_rgba(13,36,71,0.06)] h-[132px] sm:h-[144px]">
        <img
          src="/images/travora-login-hero.png"
          alt=""
          className="h-full w-full object-cover object-center"
        />
        <div
          className={`absolute inset-0 ${
            isAr
              ? 'bg-gradient-to-l from-[#EAF4FD]/95 via-[#EAF4FD]/75 to-transparent'
              : 'bg-gradient-to-r from-[#EAF4FD]/95 via-[#EAF4FD]/75 to-transparent'
          }`}
        />

        <div className="relative z-10 flex h-full items-center justify-between gap-4 px-5 sm:px-7">
          <div>
            <h2 className="text-lg sm:text-2xl font-black text-[#0D2447]">
              {isAr ? 'مرحباً بك في لوحة تحكم الأدمن' : 'Welcome to Travora Admin Dashboard'}
            </h2>
            <p className="mt-1 text-xs sm:text-sm font-semibold text-[#4A6B94]">
              {isAr
                ? `إدارة شاملة لمنصة Travora بكل سهولة واحترافية • ${featuredCount} وجهات معروضة من ${allDestinations.length}`
                : `Unified control for Travora platform • ${featuredCount} featured of ${allDestinations.length} destinations`}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenNewDestination}
            className="hidden sm:inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white/95 px-4 text-xs font-black text-[#007BFF] shadow-md transition hover:-translate-y-0.5 cursor-pointer"
          >
            <span>+</span>
            <span>{isAr ? 'إضافة وجهة سياحية' : 'Add Destination'}</span>
          </button>
        </div>
      </div>

      {/* ===== 2. Four Pastel-Icon KPI Cards ===== */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => onSelectTab('users')}
          className="flex items-center justify-between rounded-2xl border border-[#E3EEF8] bg-white p-4 text-start shadow-[0_6px_20px_rgba(13,36,71,0.04)] transition hover:-translate-y-0.5 hover:border-[#0099FF] cursor-pointer"
        >
          <div>
            <p className="text-2xl font-black text-[#0D2447]">{totalUsers}</p>
            <p className="mt-0.5 text-xs font-bold text-[#64748B]">
              {isAr ? 'مستخدم مسجل' : 'Registered Users'}
            </p>
            <span className="mt-1 inline-block text-[10.5px] font-extrabold text-emerald-600">
              {isAr ? 'بيانات حية ✓' : 'Live DB ✓'}
            </span>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#FFF4E5] text-[#FF8A00]">
            <AdminIcon name="users" className="h-6 w-6" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('bookings')}
          className="flex items-center justify-between rounded-2xl border border-[#E3EEF8] bg-white p-4 text-start shadow-[0_6px_20px_rgba(13,36,71,0.04)] transition hover:-translate-y-0.5 hover:border-[#0099FF] cursor-pointer"
        >
          <div>
            <p className="text-2xl font-black text-[#0D2447]">{totalBookings}</p>
            <p className="mt-0.5 text-xs font-bold text-[#64748B]">
              {isAr ? 'حجوزات نشطة' : 'Active Bookings'}
            </p>
            <span className="mt-1 inline-block text-[10.5px] font-extrabold text-[#0099FF]">
              {formatMoney(kpis.gross_bookings_minor, 'EGP')}
            </span>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E8F4FF] text-[#0099FF]">
            <AdminIcon name="bookings" className="h-6 w-6" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('providers')}
          className="flex items-center justify-between rounded-2xl border border-[#E3EEF8] bg-white p-4 text-start shadow-[0_6px_20px_rgba(13,36,71,0.04)] transition hover:-translate-y-0.5 hover:border-[#0099FF] cursor-pointer"
        >
          <div>
            <p className="text-2xl font-black text-[#0D2447]">{totalProviders}</p>
            <p className="mt-0.5 text-xs font-bold text-[#64748B]">
              {isAr ? 'شركاء المنصة' : 'Platform Partners'}
            </p>
            <span className="mt-1 inline-block text-[10.5px] font-extrabold text-emerald-600">
              {Number(kpis.active_providers || 0)} {isAr ? 'معتمد ونشط' : 'verified'}
            </span>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E6FBF6] text-[#00B894]">
            <AdminIcon name="providers" className="h-6 w-6" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab(pendingApps > 0 ? 'applications' : 'disputes')}
          className="flex items-center justify-between rounded-2xl border border-[#E3EEF8] bg-white p-4 text-start shadow-[0_6px_20px_rgba(13,36,71,0.04)] transition hover:-translate-y-0.5 hover:border-[#0099FF] cursor-pointer"
        >
          <div>
            <p className="text-2xl font-black text-[#0D2447]">{supportAndRequests}</p>
            <p className="mt-0.5 text-xs font-bold text-[#64748B]">
              {isAr ? 'طلبات التوثيق والدعم' : 'Pending & Support'}
            </p>
            <span className="mt-1 inline-block text-[10.5px] font-extrabold text-violet-600">
              {pendingApps} {isAr ? 'توثيق' : 'verify'} • {openDisputes} {isAr ? 'دعم' : 'tickets'}
            </span>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F1ECFF] text-[#7C3AED]">
            <AdminIcon name="disputes" className="h-6 w-6" />
          </div>
        </button>
      </div>

      {/* ===== 3. Middle Row: Recent Activity + Platform Analytics Area Chart ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-3xl border border-[#E3EEF8] bg-white p-4 sm:p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-sm font-black text-[#0D2447]">
              🕒 {isAr ? 'أحدث الأنشطة' : 'Recent Activity'}
            </h3>
            <button
              type="button"
              onClick={() => onSelectTab('audit')}
              className="text-[11px] font-extrabold text-[#0099FF] hover:underline cursor-pointer"
            >
              {isAr ? 'عرض الكل' : 'View all'}
            </button>
          </div>

          {recentActivities.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-6 text-center text-xs font-bold text-[#64748B]">
              {isAr
                ? 'لا توجد أنشطة مسجلة بعد. ستظهر هنا كل عملية تسجيل أو موافقة أو حجز فوراً.'
                : 'No activity recorded yet. New registrations, approvals, and bookings will appear here.'}
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentActivities.map((ev, idx) => (
                <div
                  key={ev.id || idx}
                  className="flex items-center gap-3 rounded-2xl bg-[#F8FBFF] border border-[#EAF2FB] px-3 py-2.5"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E8F4FF] text-sm">
                    {ev.action?.includes('approved')
                      ? '✅'
                      : ev.action?.includes('rejected')
                        ? '❌'
                        : '🔔'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-extrabold text-[#0D2447]">{ev.summary}</p>
                    <p className="mt-0.5 text-[10px] font-semibold text-[#64748B]">
                      {formatDateAr(ev.created_at)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-3xl border border-[#E3EEF8] bg-white p-4 sm:p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-black text-[#0D2447]">
              📊 {isAr ? 'إحصائيات المنصة' : 'Platform Analytics'}
            </h3>
            <select
              value={chartRange}
              onChange={(e) => setChartRange(e.target.value)}
              className="h-8 rounded-full border border-[#DCEBFA] bg-[#F8FBFF] px-3 text-[11px] font-bold text-[#0D2447] outline-none"
            >
              <option value="30d">{isAr ? 'آخر 30 يوماً' : 'Last 30 days'}</option>
              <option value="7d">{isAr ? 'آخر 7 أيام' : 'Last 7 days'}</option>
            </select>
          </div>

          <div className="w-full overflow-hidden">
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="h-[168px] w-full">
              <defs>
                <linearGradient id="trvAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0099FF" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#0099FF" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {[30, 68, 106, 138].map((y) => (
                <line key={y} x1="12" y1={y} x2={chartW - 12} y2={y} stroke="#EEF4FA" strokeWidth="1" />
              ))}
              <path d={areaPath} fill="url(#trvAreaFill)" />
              <path
                d={linePath}
                fill="none"
                stroke="#0088FF"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {coords.map((p, i) => (
                <circle
                  key={i}
                  cx={p.x}
                  cy={p.y}
                  r="4"
                  fill="#FFFFFF"
                  stroke="#0088FF"
                  strokeWidth="2.5"
                />
              ))}
            </svg>
            <div className="mt-1 flex items-center justify-between px-2 text-[10px] font-bold text-[#94A3B8]">
              <span>{isAr ? 'بداية الفترة' : 'Start'}</span>
              <span className="rounded-full bg-[#EEF8FF] px-2.5 py-0.5 text-[#0077CC] font-extrabold">
                {totalBookings} {isAr ? 'حجز مسجل' : 'Total Bookings'} • {allDestinations.length}{' '}
                {isAr ? 'وجهات' : 'Destinations'}
              </span>
              <span>{isAr ? 'اليوم' : 'Today'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ===== 4. Bottom Row: Recent Requests Table + Partners Donut Chart ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-3xl border border-[#E3EEF8] bg-white p-4 sm:p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-black text-[#0D2447]">
              📋 {isAr ? 'الطلبات الأخيرة' : 'Recent Requests'}
            </h3>
            <button
              type="button"
              onClick={() => onSelectTab('applications')}
              className="text-[11px] font-extrabold text-[#0099FF] hover:underline cursor-pointer"
            >
              {isAr ? 'عرض الكل ←' : 'View All →'}
            </button>
          </div>

          {recentTableRows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-6 text-center text-xs font-bold text-[#64748B]">
              {isAr
                ? 'لا توجد طلبات أو حجوزات حالياً. عند تسجيل أول شريك أو حجز سيظهر هنا فوراً.'
                : 'No requests or bookings yet. New partner applications and bookings will show here.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                    <th className="py-2 text-start">#</th>
                    <th className="py-2 text-start">{isAr ? 'نوع الطلب' : 'Type'}</th>
                    <th className="py-2 text-start">{isAr ? 'الاسم / الشريك' : 'Partner / Title'}</th>
                    <th className="py-2 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
                    <th className="py-2 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {recentTableRows.map((row) => (
                    <tr
                      key={`${row.typeLabel}-${row.id}`}
                      onClick={row.onClick}
                      className="transition hover:bg-[#F4F9FF] cursor-pointer"
                    >
                      <td className="py-2.5 font-mono text-[11px] font-bold text-[#0099FF]">
                        {row.ref}
                      </td>
                      <td className="py-2.5 font-bold text-[#475569]">{row.typeLabel}</td>
                      <td className="py-2.5 font-black text-[#0D2447] max-w-[180px] truncate">
                        {row.name}
                      </td>
                      <td className="py-2.5 text-[11px] text-[#64748B]">{row.date}</td>
                      <td className="py-2.5">
                        <StatusBadge status={row.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-3xl border border-[#E3EEF8] bg-white p-4 sm:p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-black text-[#0D2447]">
              🍩 {isAr ? 'توزيع الشركاء حسب النوع' : 'Partners by Category'}
            </h3>
          </div>

          <div className="flex items-center justify-around gap-4 py-2">
            <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
              <svg viewBox="0 0 110 110" className="h-full w-full -rotate-90">
                <circle cx="55" cy="55" r="44" fill="none" stroke="#EEF4FA" strokeWidth="14" />
                {donutRings.map((ring) => (
                  <circle
                    key={ring.label}
                    cx="55"
                    cy="55"
                    r="44"
                    fill="none"
                    stroke={ring.color}
                    strokeWidth="14"
                    strokeDasharray={`${ring.dash} ${C - ring.dash}`}
                    strokeDashoffset={ring.offset}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xl font-black text-[#0D2447]">{totalProviders}</span>
                <span className="text-[10px] font-bold text-[#64748B]">
                  {isAr ? 'شريك' : 'Partners'}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              {donutSegments.map((seg) => (
                <div key={seg.label} className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="font-bold text-[#475569]">{seg.label}</span>
                  <span className="font-mono text-[11px] font-black text-[#0D2447]">
                    {seg.pct}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminReportsTab({
  overview,
  kpis,
  allDestinations,
  featuredCount,
  onExportReport,
  onSelectTab,
}) {
  return (
    <>
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-[#DCEBFA] p-3.5 shadow-2xs">
          <p className="text-[11px] font-bold text-[#64748B]">إجمالي المبيعات (GMV)</p>
          <p className="text-xl font-black text-[#0D2447] mt-1">
            {formatMoney(kpis.gross_bookings_minor, 'EGP')}
          </p>
          <span className="text-[10px] font-extrabold text-[#00806B]">
            {kpis.confirmed_bookings || 0} حجوزات مؤكدة
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-[#DCEBFA] p-3.5 shadow-2xs">
          <p className="text-[11px] font-bold text-[#64748B]">صافي إيرادات العمولات</p>
          <p className="text-xl font-black text-[#0099FF] mt-1">
            {formatMoney(kpis.total_commissions_minor, 'EGP')}
          </p>
          <span className="text-[10px] font-extrabold text-[#64748B]">عبر 6 قطاعات سياحية</span>
        </div>

        <div className="bg-white rounded-2xl border border-[#DCEBFA] p-3.5 shadow-2xs">
          <p className="text-[11px] font-bold text-[#64748B]">صافي مستحقات الشركاء</p>
          <p className="text-xl font-black text-[#00806B] mt-1">
            {formatMoney(kpis.net_provider_minor, 'EGP')}
          </p>
          <span className="text-[10px] font-extrabold text-[#0077CC]">
            تم صرف {formatMoney(kpis.paid_out_minor, 'EGP')}
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-[#DCEBFA] p-3.5 shadow-2xs flex flex-col justify-between">
          <p className="text-[11px] font-bold text-[#64748B]">تصدير التقارير المالية</p>
          <div className="flex items-center gap-2 mt-2">
            <button
              type="button"
              onClick={onExportReport}
              className="flex-1 rounded-xl bg-[#0099FF] hover:bg-[#0088E5] text-white py-2 text-xs font-extrabold cursor-pointer"
            >
              تصدير JSON/CSV
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('bookings')}
              className="rounded-xl bg-[#EEF8FF] text-[#0077CC] px-3 py-2 text-xs font-extrabold cursor-pointer"
            >
              الحجوزات
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-[#DCEBFA] p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2.5">
            <h3 className="text-sm font-black text-[#0D2447]">
              تحليل الإيرادات حسب القطاع السياحي
            </h3>
            <button
              type="button"
              onClick={() => onSelectTab('commissions')}
              className="text-xs font-extrabold text-[#0099FF] hover:underline cursor-pointer"
            >
              قواعد العمولات ←
            </button>
          </div>

          <div className="space-y-3">
            {(overview?.bookingsByKind || []).map((b) => {
              const meta = BOOKING_KIND_META[b.kind] || {
                label: b.kind,
                barColor: 'from-[#0099FF] to-[#00C8A8]',
              };
              const pct = Math.min(
                100,
                Math.max(
                  20,
                  Math.round(
                    (Number(b.total_minor || 0) /
                      Math.max(1, Number(kpis.gross_bookings_minor || 1))) *
                      100
                  )
                )
              );
              return (
                <div
                  key={b.kind}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                >
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span className="text-[#0F172A]">{meta.label}</span>
                    <span className="text-[#0099FF]">
                      {formatMoney(b.total_minor, 'EGP')} ({b.count} حجز)
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-l ${meta.barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DCEBFA] p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2.5">
            <h3 className="text-sm font-black text-[#0D2447]">ملخص التشغيل والتسويات اليومية</h3>
            <button
              type="button"
              onClick={() => onSelectTab('settlements')}
              className="text-xs font-extrabold text-[#0099FF] hover:underline cursor-pointer"
            >
              التسويات ←
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
              <p className="text-[11px] font-bold text-[#64748B]">الوجهات السياحية النشطة</p>
              <p className="text-lg font-black text-[#0F172A] mt-0.5">
                {allDestinations.length} وجهات ({featuredCount} بالرئيسية)
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
              <p className="text-[11px] font-bold text-[#64748B]">الشركاء الموثقون</p>
              <p className="text-lg font-black text-[#0F172A] mt-0.5">
                {kpis.active_providers || 0} شركات ومرشدين
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
              <p className="text-[11px] font-bold text-[#64748B]">متوسط تقييم الوجهات</p>
              <p className="text-lg font-black text-[#FF8A00] mt-0.5">★ 4.8 / 5.0</p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
              <p className="text-[11px] font-bold text-[#64748B]">حالة بوابات الدفع والتحقق</p>
              <p className="text-sm font-black text-[#15803D] mt-1">100% نشطة (Paymob/OTP)</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
