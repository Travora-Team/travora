import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const PRIMARY_NAV_LINKS = [
  { to: "/", title: "الرئيسية", end: true },
  { to: "/reels", title: "الريلز" },
  { to: "/hotels", title: "الفنادق" },
  { to: "/destinations", title: "الوجهات" },
  { to: "/my-trips", title: "رحلاتي" },
];

const SERVICE_LINKS = [
  { to: "/restaurants", title: "المطاعم" },
  { to: "/guides", title: "المرشدون" },
  { to: "/transport", title: "النقل السياحي" },
];

const PROVIDER_DASHBOARD_META = {
  hotel: { to: "/provider/hotel", title: "لوحة الفندق" },
  restaurant: { to: "/provider/restaurant", title: "لوحة المطعم" },
  guide: { to: "/provider/guide", title: "لوحة المرشد" },
  transport: { to: "/provider/transport", title: "لوحة النقل" },
};

function getAccountDestination(user) {
  if (user?.role === "admin") return { to: "/admin", label: "لوحة الإدارة" };
  if (user?.role === "provider") {
    const isApproved =
      user.applicationStatus === "approved" || user.providerStatus === "active";
    if (!isApproved) return { to: "/partner-status", label: "حالة التوثيق" };
    const pType = user.providerType || "hotel";
    const dash = PROVIDER_DASHBOARD_META[pType] || PROVIDER_DASHBOARD_META.hotel;
    return { to: dash.to, label: dash.title };
  }
  return { to: "/my-trips", label: "حسابي" };
}

function getSettingsDestination(user) {
  if (user?.role === "admin") return "/admin";
  if (user?.role === "provider") {
    const pType = user.providerType || "hotel";
    return (PROVIDER_DASHBOARD_META[pType] || PROVIDER_DASHBOARD_META.hotel).to;
  }
  return "/my-trips?tab=profile";
}

function MenuIcon({ open }) {
  if (open) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M6 6L18 18M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 7H20M4 12H20M4 17H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Navbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isServicesOpen, setIsServicesOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const servicesRef = useRef(null);
  const userMenuRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logoutUser } = useAuth();

  const displayName = user?.fullName || user?.name || user?.email || "";
  const avatarUrl = user?.avatarUrl || user?.avatar || "";
  const accountDest = getAccountDestination(user);
  const settingsDest = getSettingsDestination(user);
  const isServiceActive = SERVICE_LINKS.some((item) => location.pathname.startsWith(item.to));

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 14);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (servicesRef.current && !servicesRef.current.contains(event.target)) {
        setIsServicesOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    setIsUserMenuOpen(false);
    setIsMobileMenuOpen(false);
    logoutUser();
    navigate("/");
  };

  const desktopLinkClass = ({ isActive }) => `
    relative flex h-full shrink-0 items-center justify-center whitespace-nowrap
    px-3 text-[14.5px] font-[700] transition-colors duration-200 xl:px-4
    ${isActive ? "text-[#0284c7]" : "text-[#10213E] hover:text-[#0284c7]"}
    after:absolute after:bottom-0 after:left-1/2 after:h-[2.5px] after:-translate-x-1/2
    after:rounded-full after:bg-[#0ea5e9] after:transition-all after:duration-200
    ${isActive ? "after:w-8 after:opacity-100" : "after:w-0 after:opacity-0"}
  `;

  return (
    <>
      <header
        className={`fixed inset-x-0 z-50 px-4 transition-all duration-300 sm:px-6 lg:px-[4%] ${
          scrolled ? "top-2.5" : "top-4"
        }`}
      >
        <nav
          dir="rtl"
          className={`mx-auto flex h-[64px] w-full max-w-[1320px] items-center justify-between gap-4 rounded-[22px] border px-4 backdrop-blur-[18px] transition-all duration-300 sm:px-5 lg:px-6 ${
            scrolled
              ? "border-slate-200/80 bg-white/95 shadow-[0_12px_36px_rgba(15,29,56,0.12)]"
              : "border-white/85 bg-white/[0.94] shadow-[0_10px_30px_rgba(15,29,56,0.08)]"
          }`}
        >
          {/* Logo - Right */}
          <Link
            to="/"
            onClick={() => setIsMobileMenuOpen(false)}
            className="flex shrink-0 flex-col items-start justify-center leading-none"
          >
            <div className="flex items-end">
              <span className="font-serif text-[27px] font-[700] tracking-[0.01em] text-[#0F1D38] sm:text-[29px]">
                Travora
              </span>
              <span className="mb-[5px] mr-[3px] block size-[5.5px] rounded-full bg-[#0ea5e9]" />
            </div>
            <span className="mt-[3px] whitespace-nowrap text-[9px] font-[500] text-[#8190A7]">
              اكتشف أكثر من مجرد وجهة
            </span>
          </Link>

          {/* Unified Desktop Navigation - Center */}
          <div className="hidden h-full flex-1 items-center justify-center gap-1 lg:flex xl:gap-3">
            {PRIMARY_NAV_LINKS.slice(0, 3).map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={desktopLinkClass}
              >
                {link.title}
              </NavLink>
            ))}

            {/* Services Dropdown */}
            <div
              ref={servicesRef}
              className="relative flex h-full shrink-0 items-center"
              onMouseEnter={() => setIsServicesOpen(true)}
              onMouseLeave={() => setIsServicesOpen(false)}
            >
              <button
                type="button"
                onClick={() => setIsServicesOpen((prev) => !prev)}
                aria-expanded={isServicesOpen}
                className={`relative flex h-full shrink-0 items-center gap-1 whitespace-nowrap px-3 text-[14.5px] font-[700] transition-colors duration-200 xl:px-4 cursor-pointer ${
                  isServiceActive || isServicesOpen
                    ? "text-[#0284c7]"
                    : "text-[#10213E] hover:text-[#0284c7]"
                } after:absolute after:bottom-0 after:left-1/2 after:h-[2.5px] after:-translate-x-1/2 after:rounded-full after:bg-[#0ea5e9] after:transition-all after:duration-200 ${
                  isServiceActive ? "after:w-8 after:opacity-100" : "after:w-0 after:opacity-0"
                }`}
              >
                <span>الخدمات</span>
                <span className={`text-[10px] transition-transform duration-200 ${isServicesOpen ? "rotate-180" : ""}`}>
                  ▾
                </span>
              </button>

              {isServicesOpen && (
                <div className="absolute right-0 top-[58px] z-50 w-44 rounded-2xl border border-slate-100 bg-white/98 p-1.5 shadow-[0_14px_34px_rgba(15,29,56,0.12)] backdrop-blur-xl">
                  {SERVICE_LINKS.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setIsServicesOpen(false)}
                      className={({ isActive }) =>
                        `block whitespace-nowrap rounded-xl px-3.5 py-2.5 text-[13.5px] font-bold transition ${
                          isActive
                            ? "bg-sky-50 text-[#0284c7]"
                            : "text-[#10213E] hover:bg-slate-50 hover:text-[#0284c7]"
                        }`
                      }
                    >
                      {item.title}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>

            {PRIMARY_NAV_LINKS.slice(3).map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={desktopLinkClass}
              >
                {link.title}
              </NavLink>
            ))}
          </div>

          {/* Auth / User Avatar Dropdown - Left */}
          <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
            {user ? (
              <div ref={userMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen((prev) => !prev)}
                  aria-expanded={isUserMenuOpen}
                  className="flex h-[42px] items-center gap-2.5 rounded-full border border-[#DCEAF7] bg-[#F5FAFF] py-1 pr-1.5 pl-3.5 text-[13.5px] font-[800] text-[#0F1D38] transition hover:border-sky-300 hover:bg-white cursor-pointer"
                >
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={displayName}
                      className="size-8 shrink-0 rounded-full object-cover ring-2 ring-white"
                    />
                  ) : (
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0ea5e9] to-[#0284c7] text-xs font-black text-white ring-2 ring-white">
                      {displayName.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="max-w-[135px] truncate">{displayName}</span>
                  <span
                    className={`text-[10px] text-slate-400 transition-transform duration-200 ${
                      isUserMenuOpen ? "rotate-180 text-[#0284c7]" : ""
                    }`}
                  >
                    ▾
                  </span>
                </button>

                {isUserMenuOpen && (
                  <div className="absolute left-0 top-[52px] z-50 w-52 overflow-hidden rounded-2xl border border-slate-100 bg-white/98 p-1.5 shadow-[0_16px_40px_rgba(15,29,56,0.14)] backdrop-blur-xl">
                    <div className="border-b border-slate-100 px-3.5 py-2.5">
                      <p className="truncate text-xs font-black text-[#0F1D38]">{displayName}</p>
                      <p className="truncate text-[11px] font-medium text-slate-400">{user.email}</p>
                    </div>

                    <div className="py-1">
                      <Link
                        to={accountDest.to}
                        onClick={() => setIsUserMenuOpen(false)}
                        className="block rounded-xl px-3.5 py-2.5 text-[13.5px] font-bold text-[#10213E] transition hover:bg-sky-50 hover:text-[#0284c7]"
                      >
                        {accountDest.label}
                      </Link>
                      <Link
                        to={settingsDest}
                        onClick={() => setIsUserMenuOpen(false)}
                        className="block rounded-xl px-3.5 py-2.5 text-[13.5px] font-bold text-[#10213E] transition hover:bg-sky-50 hover:text-[#0284c7]"
                      >
                        الإعدادات
                      </Link>
                    </div>

                    <div className="border-t border-slate-100 pt-1">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center rounded-xl px-3.5 py-2.5 text-right text-[13.5px] font-bold text-rose-600 transition hover:bg-rose-50 cursor-pointer"
                      >
                        تسجيل الخروج
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link
                  to="/partner-register"
                  className="flex h-[40px] shrink-0 items-center justify-center whitespace-nowrap rounded-[12px] border border-slate-200/90 bg-slate-50/80 px-3.5 text-[13px] font-[800] text-[#10213E] transition hover:border-sky-200 hover:bg-sky-50/70 hover:text-[#0284c7]"
                >
                  انضم كشريك
                </Link>
                <Link
                  to="/login"
                  className="flex h-[42px] shrink-0 items-center justify-center whitespace-nowrap rounded-[12px] bg-gradient-to-l from-[#0284c7] to-[#0ea5e9] px-5 text-[13.5px] font-[800] text-white shadow-[0_6px_18px_rgba(2,132,199,0.22)] transition hover:opacity-95"
                >
                  تسجيل الدخول
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((open) => !open)}
            className="flex size-[42px] shrink-0 items-center justify-center rounded-[12px] bg-sky-50 text-[#0284c7] transition hover:bg-sky-100 lg:hidden"
            aria-label={isMobileMenuOpen ? "إغلاق القائمة" : "فتح القائمة"}
            aria-expanded={isMobileMenuOpen}
          >
            <MenuIcon open={isMobileMenuOpen} />
          </button>
        </nav>
      </header>

      {/* Mobile Drawer */}
      <div
        className={`fixed inset-0 z-40 transition-all duration-300 lg:hidden ${
          isMobileMenuOpen ? "visible opacity-100" : "invisible opacity-0"
        }`}
      >
        <button
          type="button"
          onClick={() => setIsMobileMenuOpen(false)}
          aria-label="إغلاق القائمة"
          className="absolute inset-0 h-full w-full bg-[#10213E]/25 backdrop-blur-[5px]"
        />

        <div
          dir="rtl"
          className={`absolute left-4 right-4 top-[88px] rounded-[22px] border border-white/85 bg-white/[0.98] p-4 shadow-[0_20px_50px_rgba(16,33,62,0.18)] backdrop-blur-xl transition-all duration-300 ${
            isMobileMenuOpen ? "translate-y-0 scale-100 opacity-100" : "-translate-y-4 scale-[0.98] opacity-0"
          }`}
        >
          <div className="flex flex-col gap-1">
            {[...PRIMARY_NAV_LINKS.slice(0, 3), ...SERVICE_LINKS, ...PRIMARY_NAV_LINKS.slice(3)].map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={() => setIsMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex h-[46px] items-center rounded-[12px] px-4 text-[14.5px] font-[700] transition ${
                    isActive
                      ? "bg-sky-50 text-[#0284c7]"
                      : "text-[#10213E] hover:bg-slate-50"
                  }`
                }
              >
                {link.title}
              </NavLink>
            ))}
          </div>

          <div className="my-3.5 h-px bg-[#E5ECF3]" />

          {user ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-3 rounded-[14px] border border-[#E2ECF5] bg-[#F4F9FD] px-3.5 py-2.5">
                {avatarUrl ? (
                  <img src={avatarUrl} alt={displayName} className="size-9 rounded-full object-cover" />
                ) : (
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0ea5e9] to-[#0284c7] text-xs font-black text-white">
                    {displayName.charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-black text-[#0F1D38]">{displayName}</p>
                  <p className="truncate text-[11px] font-medium text-slate-500">{user.email}</p>
                </div>
              </div>
              <Link
                to={accountDest.to}
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex h-[44px] items-center rounded-[12px] px-4 text-sm font-bold text-[#10213E] hover:bg-slate-50"
              >
                {accountDest.label}
              </Link>
              <Link
                to={settingsDest}
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex h-[44px] items-center rounded-[12px] px-4 text-sm font-bold text-[#10213E] hover:bg-slate-50"
              >
                الإعدادات
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex h-[46px] w-full items-center justify-center rounded-[12px] border border-rose-200 bg-rose-50 text-[14px] font-[800] text-rose-600"
              >
                تسجيل الخروج
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Link
                to="/partner-register"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex h-[46px] w-full items-center justify-center rounded-[13px] border border-slate-200 bg-slate-50 text-[14px] font-[800] text-[#10213E]"
              >
                انضم كشريك
              </Link>
              <Link
                to="/login"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex h-[48px] w-full items-center justify-center rounded-[13px] bg-gradient-to-l from-[#0284c7] to-[#0ea5e9] text-[14.5px] font-[800] text-white shadow-[0_6px_18px_rgba(2,132,199,0.22)]"
              >
                تسجيل الدخول
              </Link>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
