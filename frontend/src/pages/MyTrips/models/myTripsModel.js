export const BOOKING_KIND_LABELS = {
  HOTEL: { icon: '🏨', label: 'حجز فندقي' },
  ACTIVITY: { icon: '⛵', label: 'نشاط ورحلة' },
  TRANSPORT: { icon: '🚘', label: 'نقل VIP' },
  RESTAURANT: { icon: '🍽️', label: 'مطعم وضيافة' },
  GUIDE: { icon: '🧭', label: 'مرشد سياحي' },
};

export const BOOKING_STATUS_META = {
  confirmed: { label: 'مؤكد ومدفوع', className: 'bg-[#E8FFFB] border-[#99F6E4] text-[#00806B]' },
  completed: { label: 'مكتمل ✓', className: 'bg-[#EEF8FF] border-[#BCE3FF] text-[#0077CC]' },
  pending_payment: { label: 'بانتظار التأكيد', className: 'bg-[#FFF5EB] border-[#FED7AA] text-[#CC6D00]' },
  cancelled: { label: 'ملغى', className: 'bg-red-50 border-red-200 text-red-600' },
};
