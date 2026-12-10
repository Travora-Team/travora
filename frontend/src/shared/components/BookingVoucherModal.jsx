import { DashboardModal } from './DashboardModal';
import { TravoraBrandLogo } from './TravoraBrandLogo';

const PAY_LABELS = {
  card: { ar: 'بطاقة بنكية (مدفوع)', en: 'Bank Card (Paid)' },
  fawry: { ar: 'فوري (مدفوع)', en: 'Fawry (Paid)' },
  wallet: { ar: 'محفظة إلكترونية (مدفوع)', en: 'E-Wallet (Paid)' },
  pay_on_arrival: { ar: 'الدفع عند الوصول', en: 'Pay on Arrival' },
};

// Deterministic crisp SVG QR-style matrix generated from booking reference (100% local, zero external API)
function LocalBookingQrSvg({ code = 'TRV-0000' }) {
  const size = 9;
  const cells = [];
  let seed = 0;
  for (let i = 0; i < code.length; i += 1) seed = (seed * 31 + code.charCodeAt(i)) % 9973;

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const isCorner =
        (r < 3 && c < 3) || (r < 3 && c >= size - 3) || (r >= size - 3 && c < 3);
      const isCornerCenter = (r === 1 && c === 1) || (r === 1 && c === size - 2) || (r === size - 2 && c === 1);
      const hashBit = ((seed + r * 17 + c * 31 + r * c * 7) % 3) === 0;
      if (isCorner || hashBit) {
        if (!isCornerCenter) cells.push({ r, c });
      }
    }
  }

  return (
    <svg viewBox="0 0 90 90" className="h-24 w-24 rounded-xl border border-[#DCEBFA] bg-white p-1.5 shadow-2xs">
      {cells.map(({ r, c }) => (
        <rect key={`${r}-${c}`} x={c * 10 + 1} y={r * 10 + 1} width="8" height="8" rx="1.5" fill="#0D2447" />
      ))}
    </svg>
  );
}

export function BookingVoucherModal({ open, booking, isAr = true, onClose }) {
  if (!open || !booking) return null;

  const payMeta = PAY_LABELS[booking.paymentMethod] || PAY_LABELS.pay_on_arrival;

  return (
    <DashboardModal
      open={open}
      onClose={onClose}
      maxWidth="max-w-md"
      title={isAr ? '🎫 تذكرة الحجز الإلكترونية' : '🎫 E-Ticket & Booking Voucher'}
      subtitle={booking.reference}
    >
      <div className="space-y-4 text-xs">
        <div className="rounded-2xl border border-[#BCE3FF] bg-gradient-to-br from-[#F4FAFF] to-white p-4">
          <div className="flex items-center justify-between border-b border-dashed border-[#CBE3F8] pb-3">
            <TravoraBrandLogo compact />
            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-black text-emerald-700">
              ✓ {isAr ? 'حجز مؤكد' : 'Confirmed'}
            </span>
          </div>

          <div className="mt-3.5 flex items-center justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              <div className="text-[10.5px] font-bold text-[#64748B]">{isAr ? 'الخدمة / المكان' : 'Service'}</div>
              <div className="text-sm font-black text-[#0D2447]">{booking.title}</div>
              <div className="font-mono text-xs font-black text-[#0099FF]">{booking.reference}</div>
            </div>
            <LocalBookingQrSvg code={booking.reference || 'TRV'} />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-dashed border-[#CBE3F8] pt-3">
            <div>
              <div className="text-[10px] font-bold text-[#64748B]">{isAr ? 'اسم المسافر' : 'Guest'}</div>
              <div className="font-black text-[#0D2447]">{booking.guestName || '—'}</div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-[#64748B]">{isAr ? 'التاريخ والوقت' : 'Date & Time'}</div>
              <div className="font-black text-[#0D2447]">{booking.checkIn} {booking.bookingTime || ''}</div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-[#64748B]">{isAr ? 'طريقة الدفع' : 'Payment'}</div>
              <div className="font-bold text-[#0077CC]">{isAr ? payMeta.ar : payMeta.en}</div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-[#64748B]">{isAr ? 'الإجمالي' : 'Total'}</div>
              <div className="font-black text-[#00806B]">
                {Number(booking.totalEgp || 0).toLocaleString(isAr ? 'ar-EG' : 'en-US')} {isAr ? 'ج.م' : 'EGP'}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-full border border-[#BCE3FF] bg-[#EEF8FF] px-4 py-2 font-black text-[#0077CC] hover:bg-[#DCEBFA] cursor-pointer"
          >
            🖨️ {isAr ? 'طباعة التذكرة' : 'Print Voucher'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer"
          >
            {isAr ? 'إغلاق' : 'Close'}
          </button>
        </div>
      </div>
    </DashboardModal>
  );
}
