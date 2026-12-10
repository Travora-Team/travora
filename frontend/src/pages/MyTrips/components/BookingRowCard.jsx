import { BOOKING_KIND_LABELS, BOOKING_STATUS_META } from '../models/myTripsModel';

export function BookingRowCard({ booking, onCancel, busyId }) {
  const kindMeta = BOOKING_KIND_LABELS[booking.kind] || { icon: '✈️', label: booking.kind };
  const statusMeta = BOOKING_STATUS_META[booking.status] || {
    label: booking.status,
    className: 'bg-[#F8FAFC] border-[#DCEBFA] text-[#475569]',
  };
  const canCancel = booking.status === 'confirmed' || booking.status === 'pending_payment';

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCEBFA] bg-[#F8FAFC] p-4">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-white border border-[#DCEBFA] px-2 py-0.5 text-[11px] font-black text-[#0D2447]">
            {kindMeta.icon} {kindMeta.label}
          </span>
          <span className="font-mono text-xs font-extrabold text-[#0099FF]">
            {booking.reference}
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${statusMeta.className}`}
          >
            {statusMeta.label}
          </span>
        </div>

        <h3 className="mt-1.5 text-sm font-black text-[#0D2447]">
          {booking.service_title_snapshot}
        </h3>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
          <span>👤 {booking.contact_name}</span>
          {booking.check_in && (
            <span>• 📅 تسجيل الدخول: {String(booking.check_in).slice(0, 10)}</span>
          )}
          {booking.meal_plan_snapshot && <span>• 🍽️ {booking.meal_plan_snapshot}</span>}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="text-left">
          <div className="text-sm font-black text-[#0D2447]">
            {Number(booking.total_egp || 0).toLocaleString('ar-EG')} ج.م
          </div>
          <div className="text-[10px] text-[#64748B]">شامل الضرائب</div>
        </div>

        {canCancel && (
          <button
            type="button"
            disabled={busyId === booking.id}
            onClick={() => onCancel(booking.id)}
            className="h-8 rounded-xl border border-red-200 bg-red-50 px-3 text-[11px] font-extrabold text-red-600 transition hover:bg-red-100 disabled:opacity-60"
          >
            {busyId === booking.id ? '...' : 'إلغاء الحجز'}
          </button>
        )}
      </div>
    </div>
  );
}
