export function DashboardModal({ open, title, subtitle, onClose, maxWidth = 'max-w-lg', children }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D2447]/50 p-3 sm:p-5 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className={`w-full ${maxWidth} overflow-hidden rounded-3xl border border-[#DCEBFA] bg-white text-[#0D2447] shadow-[0_24px_64px_rgba(13,36,71,0.28)]`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#EEF4FA] bg-[#F8FBFF] px-5 py-3.5">
          <div className="min-w-0">
            <h3 className="truncate text-sm sm:text-base font-black text-[#0D2447]">{title}</h3>
            {subtitle && <p className="mt-0.5 truncate text-[11px] font-semibold text-[#64748B]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#DCEBFA] bg-white text-xs font-black text-[#64748B] hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="max-h-[78vh] overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

export function DashboardStatsStrip({ items = [] }) {
  return (
    <div className={`grid grid-cols-2 ${items.length === 3 ? 'lg:grid-cols-3' : 'xl:grid-cols-4'} gap-3.5`}>
      {items.map((item) => (
        <div
          key={item.label}
          className="flex items-center justify-between rounded-2xl border border-[#E3EEF8] bg-white p-4 shadow-[0_6px_20px_rgba(13,36,71,0.04)]"
        >
          <div className="min-w-0">
            <p className="truncate text-lg sm:text-2xl font-black text-[#0D2447]">
              {item.value}
              {item.unit && <span className="ms-1 text-xs font-bold text-[#64748B]">{item.unit}</span>}
            </p>
            <p className="mt-0.5 truncate text-xs font-bold text-[#64748B]">{item.label}</p>
          </div>
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg ${
              item.bg || 'bg-[#E8F4FF]'
            }`}
          >
            {item.icon}
          </div>
        </div>
      ))}
    </div>
  );
}
