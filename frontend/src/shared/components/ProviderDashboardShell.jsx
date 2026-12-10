import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TravoraBrandLogo } from './TravoraBrandLogo';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export function ProviderAreaChart({ titleAr, titleEn, metricLabelAr, metricLabelEn, totalValue = 0 }) {
  const { isAr } = useLanguage();
  const [range, setRange] = useState('30d');

  const pointsByRange = {
    '7d': [0.3, 0.52, 0.44, 0.7, 0.64, 0.86, 1.0],
    '30d': [0.22, 0.38, 0.34, 0.58, 0.5, 0.76, 0.68, 0.85, 0.78, 0.92, 0.86, 1.0],
    '90d': [0.18, 0.28, 0.42, 0.39, 0.6, 0.55, 0.72, 0.81, 0.76, 0.9, 0.94, 1.0],
  };
  const raw = pointsByRange[range] || pointsByRange['30d'];
  const chartW = 520;
  const chartH = 152;
  const coords = raw.map((v, i) => ({
    x: Math.round((i / (raw.length - 1)) * (chartW - 24) + 12),
    y: Math.round(chartH - 18 - v * (chartH - 42)),
  }));
  const linePath = coords.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${chartH - 12} L ${coords[0].x} ${chartH - 12} Z`;

  return (
    <div className="rounded-3xl border border-[#E3EEF8] bg-white p-4 sm:p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-black text-[#0D2447]">
          📊 {isAr ? titleAr : titleEn}
        </h3>
        <div className="flex items-center gap-1 rounded-full bg-[#EEF5FC] p-1">
          {[
            { id: '7d', ar: '7 أيام', en: '7d' },
            { id: '30d', ar: '30 يوم', en: '30d' },
            { id: '90d', ar: '90 يوم', en: '90d' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id)}
              className={`rounded-full px-2.5 py-1 text-[10.5px] font-extrabold transition cursor-pointer ${
                range === opt.id
                  ? 'bg-[#0099FF] text-white shadow-2xs'
                  : 'text-[#475569] hover:text-[#0099FF]'
              }`}
            >
              {isAr ? opt.ar : opt.en}
            </button>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${chartW} ${chartH}`} className="h-[164px] w-full">
        <defs>
          <linearGradient id="provAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0099FF" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#0099FF" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[30, 68, 106, 138].map((y) => (
          <line key={y} x1="12" y1={y} x2={chartW - 12} y2={y} stroke="#EEF4FA" strokeWidth="1" />
        ))}
        <path d={areaPath} fill="url(#provAreaGrad)" />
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

      <div className="mt-1 flex items-center justify-between px-2 text-[10.5px] font-bold text-[#94A3B8]">
        <span>{isAr ? 'بداية الفترة' : 'Start'}</span>
        <span className="rounded-full bg-[#EEF8FF] px-3 py-0.5 text-[#0077CC] font-extrabold">
          {Number(totalValue || 0).toLocaleString(isAr ? 'ar-EG' : 'en-US')}{' '}
          {isAr ? metricLabelAr : metricLabelEn}
        </span>
        <span>{isAr ? 'اليوم' : 'Today'}</span>
      </div>
    </div>
  );
}

export function ProviderDashboardShell({
  providerName,
  roleSubtitleAr,
  roleSubtitleEn,
  navItems = [],
  activeTab,
  onSelectTab,
  onRefresh,
  loading = false,
  notificationsCount = 0,
  children,
}) {
  const { user, logoutUser } = useAuth();
  const { isAr, dir, toggleLang } = useLanguage();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logoutUser();
    navigate('/login');
  };

  const sidebarBody = (
    <div className="flex h-full flex-col bg-white text-[#0D2447]">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#EEF4FA] px-4">
        <Link to="/" aria-label="Home">
          <TravoraBrandLogo compact />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 lg:hidden cursor-pointer"
        >
          ✕
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                setMobileOpen(false);
              }}
              className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold transition cursor-pointer ${
                active
                  ? 'bg-gradient-to-l from-[#00C4FF] to-[#007BFF] text-white font-extrabold shadow-[0_8px_18px_rgba(0,153,255,0.28)]'
                  : 'text-[#475569] hover:bg-[#F2F7FD] hover:text-[#007BFF]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-base leading-none">{item.icon}</span>
                <span className="truncate">{isAr ? item.labelAr : item.labelEn}</span>
              </div>
              {item.badge !== undefined && item.badge !== null && item.badge > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none ${
                    active ? 'bg-white/25 text-white' : 'bg-[#EEF8FF] text-[#0077CC]'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {user?.role === 'admin' && (
          <Link
            to="/admin"
            className="mt-3 flex w-full items-center gap-2 rounded-xl border border-[#BCE3FF] bg-[#EEF8FF] px-3 py-2 text-xs font-extrabold text-[#0077CC] hover:bg-[#DCEBFA]"
          >
            <span>🛡️</span>
            <span>{isAr ? 'العودة للوحة الأدمن' : 'Back to Admin'}</span>
          </Link>
        )}
      </nav>

      <div className="shrink-0 space-y-2 border-t border-[#EEF4FA] p-3">
        <button
          type="button"
          onClick={() => {
            if (navItems.some((item) => item.id === 'support')) {
              onSelectTab('support');
              setMobileOpen(false);
            }
          }}
          className="flex w-full flex-col items-center justify-center gap-1 rounded-2xl bg-[#EEF6FD] border border-[#DCEBFA] py-3 text-center hover:border-[#0099FF] hover:bg-[#E4F2FE] transition cursor-pointer"
        >
          <span className="text-lg">🎧</span>
          <span className="text-xs font-black text-[#0D2447]">
            {isAr ? 'مركز الدعم 24/7' : 'Support Center 24/7'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2 text-xs font-extrabold text-[#475569] hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
        >
          <span>↪</span>
          <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div dir={dir} className="flex min-h-screen w-full bg-[#EEF5FC] text-[#0D2447] font-['Cairo']">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[236px] shrink-0 sticky top-0 h-screen border-e border-[#E3EEF8] shadow-[0_0_24px_rgba(13,36,71,0.04)]">
        {sidebarBody}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-[#0D2447]/45 backdrop-blur-xs"
          />
          <div className="relative z-10 w-[250px] max-w-[82vw] h-full shadow-2xl">{sidebarBody}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 shrink-0 border-b border-[#E3EEF8] bg-[#F3F8FD]/90 backdrop-blur-md">
          <div className="flex h-full items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-3 flex-1 max-w-md">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DCEBFA] bg-white text-[#0D2447] lg:hidden cursor-pointer"
              >
                ☰
              </button>
              <div className="relative w-full max-w-[300px]">
                <input
                  type="text"
                  placeholder={isAr ? 'بحث في لوحة التحكم...' : 'Search dashboard...'}
                  className={`h-9 w-full rounded-full border border-[#DCEBFA] bg-white px-4 text-xs font-semibold text-[#0D2447] shadow-[0_4px_14px_rgba(13,36,71,0.04)] outline-none focus:border-[#0099FF] ${
                    isAr ? 'pl-9' : 'pr-9'
                  }`}
                />
                <span
                  className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-xs text-[#64748B] ${
                    isAr ? 'left-3' : 'right-3'
                  }`}
                >
                  🔍
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {onRefresh && (
                <button
                  type="button"
                  onClick={onRefresh}
                  title={isAr ? 'تحديث' : 'Refresh'}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DCEBFA] bg-white text-[#475569] shadow-2xs hover:text-[#0099FF] cursor-pointer"
                >
                  <span className={loading ? 'animate-spin' : ''}>↻</span>
                </button>
              )}

              <button
                type="button"
                onClick={toggleLang}
                className="inline-flex h-9 items-center gap-1 rounded-full border border-[#DCEBFA] bg-white px-3 text-[11px] font-extrabold text-[#0D2447] shadow-2xs hover:bg-[#EEF8FF] cursor-pointer"
              >
                <span>🌐</span>
                <span>{isAr ? 'EN' : 'العربية'}</span>
              </button>

              <div className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#DCEBFA] bg-white text-sm shadow-2xs">
                <span>🔔</span>
                {notificationsCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-black text-white">
                    {notificationsCount}
                  </span>
                )}
              </div>

              <div className="hidden sm:flex items-center gap-2 rounded-full border border-[#DCEBFA] bg-white py-1 px-2.5 shadow-2xs">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#00C4FF] to-[#007BFF] text-xs font-black text-white">
                  {(providerName || 'P').charAt(0).toUpperCase()}
                </span>
                <div className="leading-tight">
                  <div className="max-w-[125px] truncate text-xs font-black text-[#0D2447]">
                    {providerName}
                  </div>
                  <div className="text-[9.5px] font-bold text-[#64748B]">
                    {isAr ? roleSubtitleAr : roleSubtitleEn}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="mx-auto w-full max-w-[1340px] flex-1 px-4 sm:px-6 py-4 space-y-4">
          {children}
        </main>
      </div>
    </div>
  );
}
