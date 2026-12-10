import { useState } from 'react';
import { useAuth } from '../../../shared/context/AuthContext';
import { BookingVoucherModal } from '../../../shared/components/BookingVoucherModal';

const PAYMENT_OPTIONS = [
  { id: 'card', label: '💳 بطاقة بنكية' },
  { id: 'fawry', label: '🧾 فوري (Fawry)' },
  { id: 'wallet', label: '📱 محفظة إلكترونية' },
  { id: 'pay_on_arrival', label: '🏨 الدفع عند الوصول' },
];

export function HotelBookingModal({ hotel, onClose, onConfirmBooking }) {
  const { user } = useAuth();
  const rooms = hotel?.rooms || [];
  const [selectedRoomId, setSelectedRoomId] = useState(rooms[0]?.id || '');
  const [nights, setNights] = useState(2);
  const [adults, setAdults] = useState(2);
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [contactName, setContactName] = useState(user?.fullName || user?.name || '');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [contactPhone, setContactPhone] = useState(user?.phone || '+201099887711');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  if (!hotel) return null;

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId) || rooms[0];
  const nightlyPrice = selectedRoom?.nightly_price_egp || hotel.startingPriceEgp || 7200;
  const subtotal = nightlyPrice * nights;
  const tax = Math.round(subtotal * 0.14);
  const serviceFee = 500;
  const total = subtotal + tax + serviceFee;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await onConfirmBooking({
        hotelId: hotel.id,
        roomTypeId: selectedRoom?.id,
        nights,
        adults,
        paymentMethod,
        contactName: contactName || 'مسافر ترافورا',
        contactEmail: contactEmail || 'traveler@travora.eg',
        contactPhone: contactPhone || '+201099887711',
      });
      const bk = res?.data?.booking || null;
      if (bk) {
        setConfirmedBooking({
          reference: bk.reference,
          title: hotel.name_ar,
          roomName: bk.room_name_ar || selectedRoom?.name_ar || '',
          serviceType: 'hotel',
          guestName: contactName || 'مسافر ترافورا',
          checkIn: bk.check_in || new Date().toISOString().slice(0, 10),
          guestsCount: adults,
          totalEgp: bk.total_egp || total,
          paymentMethod,
          status: 'confirmed',
        });
      }
    } catch (err) {
      setError(err.message || 'تعذر تأكيد الحجز، يرجى المحاولة مرة أخرى.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedBooking) {
    return (
      <BookingVoucherModal
        open
        booking={confirmedBooking}
        onClose={onClose}
      />
    );
  }

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D2447]/55 p-3 sm:p-5 backdrop-blur-sm font-['Cairo']"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#DCEBFA] bg-white p-5 sm:p-6 text-[#0D2447] shadow-[0_24px_60px_rgba(13,36,71,0.32)]">
        <div className="flex items-start justify-between gap-3 border-b border-[#DCEBFA] pb-3">
          <div>
            <span className="inline-flex rounded-full bg-[#EEF8FF] border border-[#BCE3FF] px-2.5 py-0.5 text-[10px] font-extrabold text-[#0077CC]">
              🏨 حجز فندقي فوري مؤكد
            </span>
            <h2 className="mt-1 text-base font-black text-[#0D2447]">{hotel.name_ar}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] text-xs font-black text-[#475569] hover:bg-red-50 hover:text-red-600"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold text-[#0D2447]">اختر الغرفة / الجناح</label>
              <select
                value={selectedRoomId}
                onChange={(e) => setSelectedRoomId(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] px-3 text-xs font-bold outline-none focus:border-[#0099FF] focus:bg-white"
              >
                {rooms.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    {rt.name_ar} — {Number(rt.nightly_price_egp).toLocaleString('ar-EG')} ج.م / ليلة
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0D2447]">عدد الليالي</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={nights}
                  onChange={(e) => setNights(Math.max(1, Number(e.target.value) || 1))}
                  className="h-9 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] px-3 text-xs outline-none focus:border-[#0099FF] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0D2447]">عدد الضيوف</label>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={adults}
                  onChange={(e) => setAdults(Math.max(1, Number(e.target.value) || 1))}
                  className="h-9 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] px-3 text-xs outline-none focus:border-[#0099FF] focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0D2447]">اسم النزيل *</label>
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="الاسم الكامل"
                  className="h-9 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] px-3 text-xs outline-none focus:border-[#0099FF] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0D2447]">رقم الهاتف *</label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="h-9 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] px-3 text-left text-xs outline-none focus:border-[#0099FF] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#0D2447]">البريد الإلكتروني لتأكيد الحجز</label>
              <input
                type="email"
                dir="ltr"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="name@example.com"
                className="h-9 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] px-3 text-left text-xs outline-none focus:border-[#0099FF] focus:bg-white"
              />
            </div>

            {/* Local Payment Method Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#0D2447]">طريقة الدفع</label>
              <div className="grid grid-cols-2 gap-2">
                {PAYMENT_OPTIONS.map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPaymentMethod(pm.id)}
                    className={`rounded-xl border px-3 py-2 text-xs font-extrabold transition cursor-pointer ${
                      paymentMethod === pm.id
                        ? 'border-[#0099FF] bg-[#EEF8FF] text-[#0077CC]'
                        : 'border-[#DCEBFA] bg-[#F8FAFC] text-[#475569] hover:border-[#BCE3FF]'
                    }`}
                  >
                    {pm.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Price Breakdown */}
            <div className="rounded-2xl border border-[#BCE3FF] bg-[#EEF8FF] p-3.5 text-xs space-y-1">
              <div className="flex justify-between text-[#475569]">
                <span>
                  الإقامة ({nights} ليالٍ × {nightlyPrice.toLocaleString('ar-EG')} ج.م)
                </span>
                <span className="font-bold">{subtotal.toLocaleString('ar-EG')} ج.م</span>
              </div>
              <div className="flex justify-between text-[#475569]">
                <span>الضرائب السياحية (14%) + رسوم الخدمة</span>
                <span className="font-bold">{(tax + serviceFee).toLocaleString('ar-EG')} ج.م</span>
              </div>
              <div className="flex justify-between border-t border-[#BCE3FF] pt-1.5 text-sm font-black text-[#0D2447]">
                <span>الإجمالي النهائي</span>
                <span className="text-[#0099FF]">{total.toLocaleString('ar-EG')} ج.م</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex h-10 w-full items-center justify-center rounded-xl bg-gradient-to-l from-[#149EF7] to-[#0099FF] text-xs font-black text-white shadow-xs transition hover:-translate-y-0.5 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'جارٍ تأكيد الحجز وإصدار التذكرة...' : '✓ تأكيد الحجز وإصدار تذكرة QR'}
            </button>
          </form>
      </div>
    </div>
  );
}
