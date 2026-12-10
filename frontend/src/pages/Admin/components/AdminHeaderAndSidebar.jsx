import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TravoraBrandLogo } from '../../../shared/components/TravoraBrandLogo';
import { useAuth } from '../../../shared/context/AuthContext';
import { useLanguage } from '../../../shared/context/LanguageContext';
import { AdminIcon } from './adminHelpers';
import { WORKSPACE_GROUPS, WORKSPACE_LINKS, getNavBadge } from '../models/adminModel';

export function AdminHeader({
  loading,
  pendingApplications = [],
  openDisputes = [],
  onSelectTab,
  onOpenNewDestination,
  onOpenApplications,
  onOpenDisputes,
  onSelectApplication,
  onSelectDispute,
  onRefresh,
  onToggleMobileSidebar,
}) {
  const { user } = useAuth();
  const { isAr, toggleLang } = useLanguage();
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const notifRef = useRef(null);

  const totalNotifs = pendingApplications.length + openDisputes.length;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = searchQuery.trim()
    ? WORKSPACE_LINKS.filter(
        (item) =>
          item.label.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
          (item.labelEn || '').toLowerCase().includes(searchQuery.trim().toLowerCase())
      ).slice(0, 5)
    : [];

  return (
    <header className="sticky top-0 z-30 h-16 shrink-0 border-b border-[#E3EEF8] bg-[#F3F8FD]/90 backdrop-blur-md">
      <div className="flex h-full items-center justify-between gap-3 px-4 sm:px-6">
        {/* Start side: Mobile Drawer Button + Global Search Pill */}
        <div className="flex items-center gap-3 flex-1 max-w-md">
          <button
            type="button"
            onClick={onToggleMobileSidebar}
            aria-label={isAr ? 'فتح القائمة الجانبية' : 'Open sidebar'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DCEBFA] bg-white text-[#0D2447] shadow-2xs hover:bg-[#EEF8FF] lg:hidden cursor-pointer"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
            </svg>
          </button>

          {/* Rounded White Search Pill matching the mockup */}
          <div className="relative w-full max-w-[320px]">
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isAr ? 'بحث في النظام...' : 'Search system...'}
              className={`h-9 w-full rounded-full border border-[#DCEBFA] bg-white px-4 text-xs font-semibold text-[#0D2447] shadow-[0_4px_14px_rgba(13,36,71,0.04)] outline-none transition placeholder:text-[#94A3B8] focus:border-[#0099FF] ${
                isAr ? 'pl-9' : 'pr-9'
              }`}
            />
            <svg
              className={`pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B] ${
                isAr ? 'left-3' : 'right-3'
              }`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>

            {searchFocused && searchResults.length > 0 && (
              <div className="absolute top-11 inset-x-0 z-50 overflow-hidden rounded-2xl border border-[#DCEBFA] bg-white shadow-xl">
                {searchResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onMouseDown={() => {
                      onSelectTab?.(item.id);
                      setSearchQuery('');
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-start text-xs font-bold text-[#0D2447] hover:bg-[#EEF8FF] cursor-pointer"
                  >
                    <AdminIcon name={item.icon} className="h-3.5 w-3.5 text-[#0099FF]" />
                    <span>{isAr ? item.label : item.labelEn}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* End side: Quick CTA + Refresh + Language + Notifications Bell + Admin Profile */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenNewDestination}
            className="hidden md:inline-flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] hover:opacity-95 text-white px-3.5 text-xs font-extrabold shadow-[0_6px_16px_rgba(0,153,255,0.25)] transition cursor-pointer"
          >
            <span>+</span>
            <span>{isAr ? 'وجهة جديدة' : 'New Destination'}</span>
          </button>

          <button
            type="button"
            onClick={onRefresh}
            title={isAr ? 'تحديث البيانات' : 'Refresh'}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DCEBFA] bg-white text-[#475569] shadow-2xs hover:text-[#0099FF] transition cursor-pointer"
          >
            <svg
              className={`h-4 w-4 ${loading ? 'animate-spin text-[#0099FF]' : ''}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M21 12a9 9 0 1 1-2.64-6.36L21 8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M21 3v5h-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex h-9 items-center gap-1 rounded-full border border-[#DCEBFA] bg-white px-3 text-[11px] font-extrabold text-[#0D2447] shadow-2xs hover:bg-[#EEF8FF] transition cursor-pointer"
          >
            <span>🌐</span>
            <span>{isAr ? 'EN' : 'العربية'}</span>
          </button>

          {/* Interactive Notification Bell with Red Badge */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-expanded={notifOpen}
              title={isAr ? 'الإشعارات' : 'Notifications'}
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#DCEBFA] bg-white text-[#0D2447] shadow-2xs hover:bg-[#EEF8FF] transition cursor-pointer"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {totalNotifs > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-black text-white shadow-xs">
                  {totalNotifs}
                </span>
              )}
            </button>

            {notifOpen && (
              <div
                className={`absolute top-11 z-50 w-[330px] max-w-[90vw] overflow-hidden rounded-2xl border border-[#DCEBFA] bg-white shadow-[0_20px_50px_rgba(13,36,71,0.16)] ${
                  isAr ? 'left-0' : 'right-0'
                }`}
              >
                <div className="flex items-center justify-between border-b border-slate-100 bg-[#F8FAFC] px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-[#0D2447]">
                      {isAr ? '🔔 مركز الإشعارات' : '🔔 Notifications'}
                    </span>
                    <span className="rounded-full bg-[#EEF8FF] px-2 py-0.5 text-[10px] font-extrabold text-[#0077CC]">
                      {totalNotifs}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs font-bold text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <div className="max-h-[320px] overflow-y-auto divide-y divide-slate-100">
                  {totalNotifs === 0 ? (
                    <div className="px-4 py-7 text-center">
                      <div className="text-2xl">✅</div>
                      <p className="mt-1 text-xs font-extrabold text-[#0D2447]">
                        {isAr ? 'لا توجد إشعارات معلقة حالياً' : "You're all caught up!"}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {isAr
                          ? 'ستظهر هنا طلبات توثيق الشركاء وتذاكر الدعم فور وصولها.'
                          : 'New partner requests and support tickets will appear here.'}
                      </p>
                    </div>
                  ) : (
                    <>
                      {pendingApplications.map((app) => (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            onSelectApplication?.(app);
                          }}
                          className="flex w-full items-start gap-2.5 px-4 py-3 text-start transition hover:bg-[#F4F9FF] cursor-pointer"
                        >
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-50 border border-amber-200 text-sm">
                            🏨
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-black text-[#0D2447]">
                              {isAr ? 'طلب توثيق شريك جديد' : 'New Partner Application'}
                            </div>
                            <div className="truncate text-[11px] font-bold text-[#0077CC]">
                              {app.public_name_ar || app.legal_name}
                            </div>
                          </div>
                        </button>
                      ))}

                      {openDisputes.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            onSelectDispute?.(d);
                          }}
                          className="flex w-full items-start gap-2.5 px-4 py-3 text-start transition hover:bg-rose-50/50 cursor-pointer"
                        >
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-50 border border-rose-200 text-sm">
                            🎧
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-black text-[#0D2447]">
                              {isAr ? 'تذكرة دعم مفتوحة' : 'Open Support Ticket'}
                            </div>
                            <div className="truncate text-[11px] font-semibold text-slate-600">
                              {d.subject}
                            </div>
                          </div>
                        </button>
                      ))}
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2 border-t border-slate-100 bg-[#F8FAFC] px-3 py-2">
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onOpenApplications?.();
                    }}
                    className="flex-1 rounded-lg bg-[#EEF8FF] py-1.5 text-[11px] font-extrabold text-[#0077CC] hover:bg-[#DCEBFA] cursor-pointer"
                  >
                    {isAr ? 'طلبات الشركاء' : 'Applications'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onOpenDisputes?.();
                    }}
                    className="flex-1 rounded-lg bg-slate-100 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
                  >
                    {isAr ? 'الدعم الفني' : 'Support'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Admin Profile Pill */}
          <div className="hidden sm:flex items-center gap-2 rounded-full border border-[#DCEBFA] bg-white py-1 px-2.5 shadow-2xs">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#00C4FF] to-[#007BFF] text-xs font-black text-white">
              {(user?.name || 'A').charAt(0).toUpperCase()}
            </span>
            <div className="leading-tight">
              <div className="max-w-[105px] truncate text-xs font-black text-[#0D2447]">
                {isAr ? user?.name || 'مدير المنصة' : 'Platform Admin'}
              </div>
              <div className="text-[9.5px] font-bold text-[#64748B]">
                {isAr ? 'مدير المنصة' : 'Super Admin'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

export function AdminSidebar({
  activeTab,
  onSelectTab,
  kpis,
  destinationsCount,
  mobileOpen = false,
  onCloseMobile,
}) {
  const { logoutUser } = useAuth();
  const { isAr } = useLanguage();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logoutUser();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white text-[#0D2447]">
      {/* Official Travora Brand Logo at top */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#EEF4FA] px-4">
        <Link to="/" aria-label="Home">
          <TravoraBrandLogo compact />
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 lg:hidden cursor-pointer"
        >
          ✕
        </button>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        {WORKSPACE_GROUPS.map((group) => (
          <div key={group.groupLabel}>
            <p className="px-2.5 mb-1 text-[10px] font-extrabold uppercase tracking-wider text-[#94A3B8]">
              {isAr ? group.groupLabel : group.groupLabelEn || group.groupLabel}
            </p>
            <nav className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = activeTab === item.id;
                const badge = getNavBadge(item.id, kpis, destinationsCount);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      onCloseMobile?.();
                    }}
                    className={`w-full rounded-xl px-3 py-2 text-xs font-bold transition flex items-center justify-between gap-2 cursor-pointer ${
                      isActive
                        ? 'bg-gradient-to-l from-[#00C4FF] to-[#007BFF] text-white font-extrabold shadow-[0_8px_18px_rgba(0,153,255,0.28)]'
                        : 'text-[#475569] hover:bg-[#F2F7FD] hover:text-[#007BFF]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AdminIcon
                        name={item.icon}
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? 'text-white' : 'text-[#64748B]'
                        }`}
                      />
                      <span className="truncate">
                        {isAr ? item.label : item.labelEn || item.label}
                      </span>
                    </div>

                    {badge && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none ${
                          isActive
                            ? 'bg-white/25 text-white'
                            : badge.tone === 'orange'
                              ? 'bg-[#FFF5EB] text-[#CC6D00] border border-[#FED7AA]'
                              : badge.tone === 'rose'
                                ? 'bg-rose-50 text-rose-600'
                                : 'bg-[#EEF8FF] text-[#0077CC]'
                        }`}
                      >
                        {badge.text}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        ))}
      </div>

      {/* Bottom 24/7 Support Card & Sign Out matching the mockup */}
      <div className="shrink-0 space-y-2 border-t border-[#EEF4FA] p-3">
        <button
          type="button"
          onClick={() => {
            onSelectTab('disputes');
            onCloseMobile?.();
          }}
          className="flex w-full flex-col items-center justify-center gap-1 rounded-2xl bg-[#EEF6FD] border border-[#DCEBFA] py-3 text-center transition hover:bg-[#E2F1FC] cursor-pointer"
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
    <>
      <aside className="hidden lg:block w-[238px] shrink-0 sticky top-0 h-screen border-e border-[#E3EEF8] shadow-[0_0_24px_rgba(13,36,71,0.04)]">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label={isAr ? 'إغلاق القائمة' : 'Close sidebar'}
            onClick={onCloseMobile}
            className="fixed inset-0 bg-[#0D2447]/45 backdrop-blur-xs"
          />
          <div className="relative z-10 w-[252px] max-w-[82vw] h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
