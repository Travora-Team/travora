import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardModal, DashboardStatsStrip } from '../../../shared/components/DashboardModal';
import { ReelVideoUploader } from '../../../shared/components/ReelVideoUploader';
import { guideProviderApi } from '../api/guideApi';

const CITIES = [
  { slug: 'giza', ar: 'الجيزة' },
  { slug: 'cairo', ar: 'القاهرة' },
  { slug: 'luxor', ar: 'الأقصر' },
  { slug: 'aswan', ar: 'أسوان' },
  { slug: 'alexandria', ar: 'الإسكندرية' },
  { slug: 'sharm-el-sheikh', ar: 'شرم الشيخ' },
  { slug: 'hurghada', ar: 'الغردقة' },
];

const MEDIA_THEMES = [
  { id: 'pyramids', ar: 'أهرامات الجيزة', en: 'Giza Pyramids' },
  { id: 'luxor', ar: 'معابد الأقصر', en: 'Luxor Temples' },
  { id: 'cairo', ar: 'القاهرة التاريخية', en: 'Historic Cairo' },
  { id: 'khan-el-khalili', ar: 'خان الخليلي', en: 'Khan El Khalili' },
  { id: 'nile', ar: 'أسوان والنيل', en: 'Aswan & Nile' },
  { id: 'sharm', ar: 'البحر الأحمر', en: 'Red Sea' },
];

const EMPTY_TOUR = {
  titleAr: '',
  cityAr: 'الجيزة والقاهرة',
  durationHours: 5,
  languages: 'العربية • الإنجليزية',
  maxGroupSize: 6,
  pricePerDayEgp: 3000,
  meetingPoint: 'بوابة المعلم السياحي الرئيسية',
  descriptionAr: '',
};

export function GuideToursTab({ isAr, providerCtx, tours, onUpdated, notify }) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(EMPTY_TOUR);

  const filtered = tours.filter((t) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (t.titleAr || '').toLowerCase().includes(q) || (t.meetingPoint || '').toLowerCase().includes(q);
  });

  const activeCount = tours.filter((t) => t.status !== 'paused').length;
  const avgPrice = tours.length
    ? Math.round(tours.reduce((s, t) => s + (Number(t.pricePerDayEgp) || 0), 0) / tours.length)
    : 0;

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_TOUR);
    setModalOpen(true);
  };

  const openEdit = (tour) => {
    setEditingId(tour.id);
    setForm({
      titleAr: tour.titleAr || '',
      cityAr: tour.cityAr || 'الجيزة والقاهرة',
      durationHours: tour.durationHours || 5,
      languages: tour.languages || 'العربية • الإنجليزية',
      maxGroupSize: tour.maxGroupSize || 6,
      pricePerDayEgp: tour.pricePerDayEgp || 3000,
      meetingPoint: tour.meetingPoint || '',
      descriptionAr: tour.descriptionAr || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.titleAr.trim()) return;
    setSubmitting(true);
    try {
      if (editingId) {
        await guideProviderApi.updateGuidedTour(editingId, { ...providerCtx, ...form });
        notify(isAr ? 'تم تحديث الجولة السياحية بنجاح.' : 'Tour updated.');
      } else {
        await guideProviderApi.addGuidedTour({ ...providerCtx, ...form });
        notify(isAr ? 'تمت إضافة الجولة السياحية الجديدة بنجاح.' : 'Tour added.');
      }
      setModalOpen(false);
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (tour) => {
    try {
      await guideProviderApi.updateGuidedTour(tour.id, {
        ...providerCtx,
        status: tour.status === 'paused' ? 'active' : 'paused',
      });
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    }
  };

  const handleDelete = async (tourId) => {
    try {
      await guideProviderApi.deleteGuidedTour(tourId, providerCtx);
      notify(isAr ? 'تم حذف الجولة السياحية.' : 'Tour deleted.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    }
  };

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'إجمالي الجولات' : 'Total Tours', value: tours.length, icon: '📍', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'جولات نشطة' : 'Active Tours', value: activeCount, icon: '✅', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'جولات متوقفة' : 'Paused', value: tours.length - activeCount, icon: '⏸️', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'متوسط السعر' : 'Avg Price', value: avgPrice.toLocaleString(isAr ? 'ar-EG' : 'en-US'), unit: 'EGP', icon: '💰', bg: 'bg-[#F1ECFF]' },
        ]}
      />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-black text-[#0D2447]">
              📍 {isAr ? 'جدول جولاتي السياحية' : 'My Guided Tours'}
            </h2>
            <p className="text-[11px] font-semibold text-[#64748B]">
              {isAr ? `عرض ${filtered.length} من ${tours.length} جولة` : `Showing ${filtered.length} of ${tours.length}`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'بحث في الجولات...' : 'Search tours...'}
              className="h-9 w-48 rounded-full border border-[#DCEBFA] bg-[#F8FBFF] px-3.5 text-xs outline-none focus:border-[#0099FF] focus:bg-white"
            />
            <button
              type="button"
              onClick={openAdd}
              className="flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 text-xs font-black text-white shadow-xs cursor-pointer"
            >
              <span>+</span>
              <span>{isAr ? 'إضافة جولة جديدة' : 'Add Tour'}</span>
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">
            {isAr ? 'لا توجد جولات منشورة حالياً. اضغط «+ إضافة جولة جديدة» للبدء.' : 'No tours yet.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                  <th className="py-2.5 text-start">{isAr ? 'عنوان الجولة' : 'Tour Title'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'المدة' : 'Duration'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'المجموعة' : 'Max Group'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'اللغات' : 'Languages'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'السعر' : 'Price'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                  <th className="py-2.5 text-end">{isAr ? 'إجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filtered.map((t) => (
                  <tr key={t.id} className="hover:bg-[#F8FBFF]/80">
                    <td className="py-3">
                      <div className="font-black text-[#0D2447]">{t.titleAr}</div>
                      <div className="mt-0.5 text-[10.5px] text-[#64748B]">📍 {t.meetingPoint}</div>
                    </td>
                    <td className="py-3 font-bold text-[#475569]">{t.durationHours} {isAr ? 'ساعات' : 'hrs'}</td>
                    <td className="py-3 font-bold">{t.maxGroupSize} {isAr ? 'أفراد' : 'pax'}</td>
                    <td className="py-3 text-[#64748B]">{t.languages}</td>
                    <td className="py-3 font-black text-[#00806B]">
                      {Number(t.pricePerDayEgp).toLocaleString(isAr ? 'ar-EG' : 'en-US')} {isAr ? 'ج.م' : 'EGP'}
                    </td>
                    <td className="py-3">
                      <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${t.status !== 'paused' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                        {t.status !== 'paused' ? (isAr ? 'نشطة' : 'Active') : (isAr ? 'متوقفة' : 'Paused')}
                      </span>
                    </td>
                    <td className="py-3 text-end">
                      <div className="inline-flex items-center gap-1.5">
                        <button type="button" onClick={() => toggleStatus(t)} className="rounded-lg border border-[#DCEBFA] bg-white px-2 py-1 text-[10px] font-extrabold text-[#0077CC] cursor-pointer">
                          {t.status !== 'paused' ? (isAr ? 'إيقاف' : 'Pause') : (isAr ? 'تفعيل' : 'Enable')}
                        </button>
                        <button type="button" onClick={() => openEdit(t)} className="rounded-lg border border-[#DCEBFA] bg-white px-2 py-1 text-[10px] font-extrabold cursor-pointer">
                          ✏️ {isAr ? 'تعديل' : 'Edit'}
                        </button>
                        <button type="button" onClick={() => handleDelete(t.id)} className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-extrabold text-rose-600 cursor-pointer">
                          🗑
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DashboardModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? (isAr ? '✏️ تعديل الجولة السياحية' : 'Edit Tour') : (isAr ? '+ إضافة جولة سياحية جديدة' : 'Add New Tour')}
      >
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-bold">{isAr ? 'عنوان الجولة *' : 'Tour Title *'}</label>
            <input type="text" required value={form.titleAr} onChange={(e) => setForm((p) => ({ ...p, titleAr: e.target.value }))} placeholder={isAr ? 'مثال: جولة الأهرامات والمتحف المصري الكبير' : 'e.g. Pyramids & GEM Private Tour'} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'المدة (ساعات)' : 'Hours'}</label>
              <input type="number" min={1} value={form.durationHours} onChange={(e) => setForm((p) => ({ ...p, durationHours: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'أقصى عدد' : 'Max Group'}</label>
              <input type="number" min={1} value={form.maxGroupSize} onChange={(e) => setForm((p) => ({ ...p, maxGroupSize: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'السعر (ج.م)' : 'Price (EGP)'}</label>
              <input type="number" min={100} value={form.pricePerDayEgp} onChange={(e) => setForm((p) => ({ ...p, pricePerDayEgp: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'اللغات المتاحة' : 'Languages'}</label>
              <input type="text" value={form.languages} onChange={(e) => setForm((p) => ({ ...p, languages: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'نقطة التجمع' : 'Meeting Point'}</label>
              <input type="text" value={form.meetingPoint} onChange={(e) => setForm((p) => ({ ...p, meetingPoint: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
            </div>
          </div>
          <div>
            <label className="mb-1 block font-bold">{isAr ? 'وصف المسار والبرنامج' : 'Itinerary Description'}</label>
            <textarea rows={3} value={form.descriptionAr} onChange={(e) => setForm((p) => ({ ...p, descriptionAr: e.target.value }))} className="w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] p-3 outline-none" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" disabled={submitting} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer">{submitting ? '...' : editingId ? (isAr ? 'حفظ التعديلات' : 'Save') : (isAr ? '+ نشر الجولة' : '+ Publish')}</button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}

export function GuideBookingsTab({ isAr, providerCtx, bookings, tours, onUpdated, notify }) {
  const [filter, setFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    travelerName: '',
    travelerPhone: '',
    tourTitle: tours[0]?.titleAr || 'جولة الأهرامات والجيزة الخاصة',
    tourDate: new Date().toISOString().slice(0, 10),
    tourTime: '09:00 صباحاً',
    language: 'العربية والإنجليزية',
    guestsCount: 4,
    amountEgp: 3000,
  });

  const filtered = filter === 'all' ? bookings : bookings.filter((b) => b.status === filter);
  const confirmedCount = bookings.filter((b) => b.status === 'confirmed' || b.status === 'completed').length;
  const pendingCount = bookings.filter((b) => b.status === 'pending').length;
  const totalRev = bookings.filter((b) => b.status !== 'cancelled').reduce((s, b) => s + (Number(b.amountEgp) || 0), 0);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.travelerName.trim()) return;
    setSubmitting(true);
    try {
      await guideProviderApi.addBooking({ ...providerCtx, ...form });
      setModalOpen(false);
      setForm((p) => ({ ...p, travelerName: '', travelerPhone: '' }));
      notify(isAr ? 'تم تسجيل الحجز بنجاح.' : 'Booking recorded.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatus = async (bookingId, status) => {
    try {
      await guideProviderApi.updateBookingStatus(bookingId, { ...providerCtx, status });
      notify(isAr ? 'تم تحديث حالة الحجز.' : 'Status updated.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    }
  };

  const badge = (status) => {
    if (status === 'completed') return { cls: 'bg-sky-50 text-sky-700 border-sky-200', ar: 'مكتمل', en: 'Completed' };
    if (status === 'cancelled') return { cls: 'bg-rose-50 text-rose-700 border-rose-200', ar: 'ملغي', en: 'Cancelled' };
    if (status === 'pending') return { cls: 'bg-amber-50 text-amber-700 border-amber-200', ar: 'قيد الانتظار', en: 'Pending' };
    return { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', ar: 'مؤكدة', en: 'Confirmed' };
  };

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'إجمالي الحجوزات' : 'Total Bookings', value: bookings.length, icon: '📅', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'المؤكدة والمكتملة' : 'Confirmed', value: confirmedCount, icon: '✅', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'قيد الانتظار' : 'Pending', value: pendingCount, icon: '⏳', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'إجمالي الأرباح' : 'Earnings', value: totalRev.toLocaleString(isAr ? 'ar-EG' : 'en-US'), unit: 'EGP', icon: '💰', bg: 'bg-[#F1ECFF]' },
        ]}
      />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', ar: 'الكل', en: 'All' },
              { id: 'pending', ar: 'قيد الانتظار', en: 'Pending' },
              { id: 'confirmed', ar: 'مؤكدة', en: 'Confirmed' },
              { id: 'completed', ar: 'مكتملة', en: 'Completed' },
              { id: 'cancelled', ar: 'ملغاة', en: 'Cancelled' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`rounded-full px-3 py-1.5 text-[11px] font-extrabold cursor-pointer ${filter === f.id ? 'bg-[#0099FF] text-white' : 'bg-[#EEF5FC] text-[#475569]'}`}
              >
                {isAr ? f.ar : f.en}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 text-xs font-black text-white shadow-xs cursor-pointer"
          >
            <span>+</span>
            <span>{isAr ? 'تسجيل حجز جديد' : 'Add Booking'}</span>
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">
            {isAr ? 'لا توجد حجوزات مطابقة حالياً.' : 'No bookings found.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                  <th className="py-2.5 text-start">#</th>
                  <th className="py-2.5 text-start">{isAr ? 'المسافر / المجموعة' : 'Traveler'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الجولة' : 'Tour'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الموعد' : 'Date'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الأشخاص' : 'Guests'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'القيمة' : 'Amount'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                  <th className="py-2.5 text-end">{isAr ? 'إجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filtered.map((b) => {
                  const st = badge(b.status);
                  return (
                    <tr key={b.id} className="hover:bg-[#F8FBFF]/80">
                      <td className="py-3 font-mono font-black text-[#0099FF]">{b.reference}</td>
                      <td className="py-3">
                        <div className="font-black text-[#0D2447]">{b.travelerName}</div>
                        {b.travelerPhone && <div className="text-[10.5px] text-[#64748B]">{b.travelerPhone}</div>}
                      </td>
                      <td className="py-3 font-semibold text-[#475569]">{b.tourTitle}</td>
                      <td className="py-3 text-[#64748B]">{b.tourDate} {b.tourTime || ''}</td>
                      <td className="py-3 font-bold">{b.guestsCount}</td>
                      <td className="py-3 font-black text-[#00806B]">{Number(b.amountEgp || 0).toLocaleString(isAr ? 'ar-EG' : 'en-US')} ج.م</td>
                      <td className="py-3"><span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${st.cls}`}>{isAr ? st.ar : st.en}</span></td>
                      <td className="py-3 text-end">
                        <div className="inline-flex gap-1">
                          {b.status !== 'confirmed' && <button type="button" onClick={() => handleStatus(b.id, 'confirmed')} className="rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-1 text-[10px] font-extrabold text-emerald-700 cursor-pointer">{isAr ? 'تأكيد' : 'Confirm'}</button>}
                          {b.status !== 'completed' && <button type="button" onClick={() => handleStatus(b.id, 'completed')} className="rounded-lg bg-sky-50 border border-sky-200 px-2 py-1 text-[10px] font-extrabold text-sky-700 cursor-pointer">{isAr ? 'إتمام' : 'Done'}</button>}
                          {b.status !== 'cancelled' && <button type="button" onClick={() => handleStatus(b.id, 'cancelled')} className="rounded-lg bg-rose-50 border border-rose-200 px-2 py-1 text-[10px] font-extrabold text-rose-600 cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DashboardModal open={modalOpen} onClose={() => setModalOpen(false)} title={isAr ? '+ تسجيل حجز جولة جديد' : '+ Add Tour Booking'}>
        <form onSubmit={handleAdd} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-bold">{isAr ? 'اسم المسافر أو المجموعة *' : 'Traveler Name *'}</label>
            <input type="text" required value={form.travelerName} onChange={(e) => setForm((p) => ({ ...p, travelerName: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'رقم الهاتف' : 'Phone'}</label>
              <input type="text" value={form.travelerPhone} onChange={(e) => setForm((p) => ({ ...p, travelerPhone: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'عدد الأشخاص' : 'Guests'}</label>
              <input type="number" min={1} value={form.guestsCount} onChange={(e) => setForm((p) => ({ ...p, guestsCount: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
            </div>
          </div>
          <div>
            <label className="mb-1 block font-bold">{isAr ? 'الجولة السياحية' : 'Tour'}</label>
            <input type="text" value={form.tourTitle} onChange={(e) => setForm((p) => ({ ...p, tourTitle: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'التاريخ' : 'Date'}</label>
              <input type="date" value={form.tourDate} onChange={(e) => setForm((p) => ({ ...p, tourDate: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2 outline-none" />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'الوقت' : 'Time'}</label>
              <input type="text" value={form.tourTime} onChange={(e) => setForm((p) => ({ ...p, tourTime: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'القيمة (ج.م)' : 'Amount'}</label>
              <input type="number" min={0} value={form.amountEgp} onChange={(e) => setForm((p) => ({ ...p, amountEgp: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" disabled={submitting} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer">{submitting ? '...' : isAr ? '+ حفظ الحجز' : '+ Save'}</button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}

export function GuideReelsTab({ isAr, providerCtx, providerName, reels, onUpdated, notify }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const makeDefault = () => ({
    titleAr: '',
    placeNameAr: providerName || '',
    citySlug: 'giza',
    cityNameAr: 'الجيزة',
    categoryAr: 'آثار وحضارة',
    shortInfoAr: '',
    tagsAr: 'آثار • مرشد سياحي • تاريخ • جولات',
    mediaKey: 'pyramids',
    assetId: null,
    estimatedBudgetEgp: 2500,
    bestTimeAr: '09:00 صباحاً',
  });
  const [form, setForm] = useState(makeDefault);

  const openAdd = () => {
    setEditingId(null);
    setForm(makeDefault());
    setModalOpen(true);
  };

  const openEdit = (rl) => {
    setEditingId(rl.id);
    setForm({
      titleAr: rl.title_ar || '',
      placeNameAr: rl.place_name_ar || providerName || '',
      citySlug: rl.city_slug || 'giza',
      cityNameAr: rl.city_name_ar || 'الجيزة',
      categoryAr: rl.category_ar || 'آثار وحضارة',
      shortInfoAr: rl.short_info_ar || '',
      tagsAr: rl.tags_ar || '',
      mediaKey: rl.media_key || 'pyramids',
      assetId: rl.asset_id || null,
      estimatedBudgetEgp: rl.estimated_budget_egp || 2500,
      bestTimeAr: rl.best_time_ar || '09:00 صباحاً',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.titleAr.trim()) return;
    setSubmitting(true);
    try {
      if (editingId) {
        await guideProviderApi.updateReel(editingId, form);
        notify(isAr ? 'تم تحديث الريل بنجاح.' : 'Reel updated.');
      } else {
        await guideProviderApi.createReel({ ...providerCtx, ...form });
        notify(isAr ? 'تم نشر الريل بنجاح وسيظهر للمسافرين في الريلز.' : 'Reel published!');
      }
      setModalOpen(false);
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (rl) => {
    try {
      await guideProviderApi.updateReel(rl.id, { status: rl.status === 'hidden' ? 'published' : 'hidden' });
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    }
  };

  const handleDelete = async (id) => {
    try {
      await guideProviderApi.deleteReel(id);
      notify(isAr ? 'تم حذف الريل.' : 'Reel deleted.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    }
  };

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'إجمالي الريلز' : 'Total Reels', value: reels.length, icon: '🎬', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'منشور حالياً' : 'Live', value: reels.filter((r) => r.status !== 'hidden').length, icon: '🟢', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'المشاهدات' : 'Views', value: reels.reduce((s, r) => s + (Number(r.views_count) || 0), 0), icon: '👁️', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'الإعجابات' : 'Likes', value: reels.reduce((s, r) => s + (Number(r.likes_count) || 0), 0), icon: '❤️', bg: 'bg-[#F1ECFF]' },
        ]}
      />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">🎥 {isAr ? 'جدول الريلز السياحية' : 'My Travel Reels'}</h2>
          <div className="flex items-center gap-2">
            <Link to="/reels" className="rounded-full border border-[#DCEBFA] bg-[#F8FBFF] px-3.5 py-2 text-xs font-extrabold text-[#0077CC]">{isAr ? 'معاينة الريلز ←' : 'View Reels →'}</Link>
            <button type="button" onClick={openAdd} className="flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 text-xs font-black text-white shadow-xs cursor-pointer">+ {isAr ? 'رفع ونشر ريل جديد' : 'Upload Reel'}</button>
          </div>
        </div>

        {reels.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">
            {isAr ? 'شارك مقاطع قصيرة من جولاتك لجذب المزيد من المسافرين!' : 'No reels published yet.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                  <th className="py-2.5 text-start">{isAr ? 'العنوان' : 'Title'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'المدينة' : 'City'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الجودة' : 'Quality'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'المشاهدات' : 'Views'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                  <th className="py-2.5 text-end">{isAr ? 'إجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {reels.map((rl) => (
                  <tr key={rl.id} className="hover:bg-[#F8FBFF]/80">
                    <td className="py-3 font-black text-[#0D2447]">{rl.title_ar}</td>
                    <td className="py-3 text-[#475569]">{rl.city_name_ar}</td>
                    <td className="py-3"><span className="rounded-full bg-[#EEF8FF] border border-[#BCE3FF] px-2 py-0.5 text-[10px] font-extrabold text-[#0077CC]">{rl.hls_url ? (isAr ? 'فيديو عالي الجودة' : 'HD Video') : (isAr ? 'فيديو' : 'Video')}</span></td>
                    <td className="py-3 font-bold">👁 {rl.views_count || 0}</td>
                    <td className="py-3"><span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${rl.status !== 'hidden' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>{rl.status !== 'hidden' ? (isAr ? 'منشور' : 'Live') : (isAr ? 'مخفي' : 'Hidden')}</span></td>
                    <td className="py-3 text-end">
                      <div className="inline-flex gap-1.5">
                        <button type="button" onClick={() => toggleStatus(rl)} className="rounded-lg border border-[#DCEBFA] bg-white px-2 py-1 text-[10px] font-extrabold text-[#0077CC] cursor-pointer">{rl.status !== 'hidden' ? (isAr ? 'إخفاء' : 'Hide') : (isAr ? 'نشر' : 'Publish')}</button>
                        <button type="button" onClick={() => openEdit(rl)} className="rounded-lg border border-[#DCEBFA] bg-white px-2 py-1 text-[10px] font-extrabold cursor-pointer">✏️ {isAr ? 'تعديل' : 'Edit'}</button>
                        <button type="button" onClick={() => handleDelete(rl.id)} className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-extrabold text-rose-600 cursor-pointer">🗑</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DashboardModal open={modalOpen} onClose={() => setModalOpen(false)} maxWidth="max-w-xl" title={editingId ? (isAr ? '✏️ تعديل الريل' : 'Edit Reel') : (isAr ? '🎬 رفع ونشر ريل جديد' : 'Upload Reel')}>
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          {!editingId && (
            <ReelVideoUploader isAr={isAr} providerId={providerCtx?.providerId} onAssetReady={(asset) => setForm((p) => ({ ...p, assetId: asset.id }))} />
          )}
          <div>
            <label className="mb-1 block font-bold">{isAr ? 'عنوان الريل *' : 'Title *'}</label>
            <input type="text" required value={form.titleAr} onChange={(e) => setForm((p) => ({ ...p, titleAr: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'المدينة' : 'City'}</label>
              <select value={form.citySlug} onChange={(e) => { const c = CITIES.find((x) => x.slug === e.target.value); setForm((p) => ({ ...p, citySlug: e.target.value, cityNameAr: c?.ar || 'الجيزة' })); }} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none">
                {CITIES.map((c) => <option key={c.slug} value={c.slug}>{c.ar}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'صورة الغلاف' : 'Cover'}</label>
              <select value={form.mediaKey} onChange={(e) => setForm((p) => ({ ...p, mediaKey: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none">
                {MEDIA_THEMES.map((m) => <option key={m.id} value={m.id}>{isAr ? m.ar : m.en}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block font-bold">{isAr ? 'وصف مختصر *' : 'Short Info *'}</label>
            <input type="text" required value={form.shortInfoAr} onChange={(e) => setForm((p) => ({ ...p, shortInfoAr: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" disabled={submitting} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer">{submitting ? '...' : isAr ? '🎬 نشر الريل' : 'Publish'}</button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}

export function GuideScheduleTab({ isAr, providerCtx, schedule, onUpdated, notify }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    timeRange: '08:00 صباحاً - 04:00 عصراً',
    slotType: 'available',
    note: '',
  });

  const handleAdd = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await guideProviderApi.addScheduleSlot({ ...providerCtx, ...form });
      setModalOpen(false);
      setForm((p) => ({ ...p, note: '' }));
      notify(isAr ? 'تمت إضافة الموعد إلى جدولك الزمني.' : 'Schedule updated.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (slotId) => {
    try {
      await guideProviderApi.deleteScheduleSlot(slotId, providerCtx);
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    }
  };

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'المواعيد المسجلة' : 'Total Slots', value: schedule.length, icon: '🕒', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'أيام متاحة' : 'Available Days', value: schedule.filter((s) => s.slotType === 'available').length, icon: '✅', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'أيام إجازة' : 'Days Off', value: schedule.filter((s) => s.slotType === 'off').length, icon: '🌴', bg: 'bg-[#FFF4E5]' },
        ]}
      />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">🕒 {isAr ? 'الجدول الزمني والتوافر' : 'Availability Schedule'}</h2>
          <button type="button" onClick={() => setModalOpen(true)} className="flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 text-xs font-black text-white shadow-xs cursor-pointer">+ {isAr ? 'إضافة موعد / إجازة' : 'Add Slot'}</button>
        </div>

        {schedule.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">
            {isAr ? 'لم تضف مواعيد مخصصة بعد. يمكنك تحديد أيام التوافر أو الإجازات من هنا.' : 'No schedule slots added yet.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                  <th className="py-2.5 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الفترة الزمنية' : 'Time Range'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'ملاحظات' : 'Note'}</th>
                  <th className="py-2.5 text-end">{isAr ? 'إجراء' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {schedule.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3 font-black text-[#0D2447]">{s.date}</td>
                    <td className="py-3 text-[#475569]">{s.timeRange}</td>
                    <td className="py-3">
                      <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${s.slotType === 'off' ? 'bg-rose-50 text-rose-700 border-rose-200' : s.slotType === 'booked' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                        {s.slotType === 'off' ? (isAr ? 'إجازة' : 'Day Off') : s.slotType === 'booked' ? (isAr ? 'محجوز' : 'Booked') : (isAr ? 'متاح' : 'Available')}
                      </span>
                    </td>
                    <td className="py-3 text-[#64748B]">{s.note || '—'}</td>
                    <td className="py-3 text-end"><button type="button" onClick={() => handleDelete(s.id)} className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-extrabold text-rose-600 cursor-pointer">🗑</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DashboardModal open={modalOpen} onClose={() => setModalOpen(false)} title={isAr ? '+ إضافة موعد للجدول الزمني' : '+ Add Schedule Slot'}>
        <form onSubmit={handleAdd} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'التاريخ *' : 'Date *'}</label>
              <input type="date" required value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'النوع' : 'Type'}</label>
              <select value={form.slotType} onChange={(e) => setForm((p) => ({ ...p, slotType: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none">
                <option value="available">{isAr ? 'متاح للجولات' : 'Available'}</option>
                <option value="booked">{isAr ? 'محجوز خاص' : 'Booked'}</option>
                <option value="off">{isAr ? 'يوم إجازة' : 'Day Off'}</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block font-bold">{isAr ? 'ساعات التوافر' : 'Time Range'}</label>
            <input type="text" value={form.timeRange} onChange={(e) => setForm((p) => ({ ...p, timeRange: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
          </div>
          <div>
            <label className="mb-1 block font-bold">{isAr ? 'ملاحظات' : 'Notes'}</label>
            <input type="text" value={form.note} onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" disabled={submitting} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer">{submitting ? '...' : isAr ? '+ حفظ الموعد' : '+ Save'}</button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}
