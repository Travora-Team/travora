import { useState } from 'react';
import { DashboardModal, DashboardStatsStrip } from '../../../shared/components/DashboardModal';
import { ProviderAreaChart } from '../../../shared/components/ProviderDashboardShell';
import { hotelProviderApi } from '../api/hotelApi';

const ROOM_CATS = {
  deluxe: { ar: 'غرفة ديلوكس', en: 'Deluxe Room' },
  suite: { ar: 'جناح فاخر', en: 'Luxury Suite' },
  standard: { ar: 'غرفة عادية', en: 'Standard Room' },
};

const EMPTY_ROOM = {
  nameAr: '',
  roomCategory: 'deluxe',
  bedDescriptionAr: 'سرير كينج ملكي فاخر',
  areaSqm: 48,
  maxOccupancy: 3,
  nightlyPriceEgp: 5500,
  totalUnits: 6,
  mealPlan: 'إفطار بوفيه مفتوح',
};

export function HotelManagementTab({ isAr, providerCtx, profile, onUpdated, notify }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    nameAr: profile?.nameAr || '',
    nameEn: profile?.nameEn || '',
    starRating: profile?.starRating || 5,
    addressAr: profile?.addressAr || '',
    phone: profile?.phone || '',
    descriptionAr: profile?.descriptionAr || '',
  });

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await hotelProviderApi.updateProfile({ ...providerCtx, ...form });
      setModalOpen(false);
      notify(isAr ? 'تم حفظ بيانات الفندق بنجاح.' : 'Hotel profile saved.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSaving(false);
    }
  };

  const rows = [
    { k: isAr ? 'اسم الفندق (عربي)' : 'Hotel Name (AR)', v: profile?.nameAr || '—' },
    { k: isAr ? 'اسم الفندق (إنجليزي)' : 'Hotel Name (EN)', v: profile?.nameEn || '—' },
    { k: isAr ? 'التصنيف الفندقي' : 'Star Rating', v: `${'★'.repeat(profile?.starRating || 5)} (${profile?.starRating || 5} نجوم)` },
    { k: isAr ? 'العنوان التفصيلي' : 'Address', v: profile?.addressAr || '—' },
    { k: isAr ? 'رقم الاستقبال والحجوزات' : 'Phone', v: profile?.phone || '—' },
    { k: isAr ? 'مواعيد الدخول / المغادرة' : 'Check-in / Out', v: `${profile?.checkInTime || '14:00'} — ${profile?.checkOutTime || '12:00'}` },
    { k: isAr ? 'نبذة عن الفندق' : 'Description', v: profile?.descriptionAr || '—' },
  ];

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'التصنيف' : 'Rating', value: `${profile?.starRating || 5} ★`, icon: '🏨', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'تسجيل الدخول' : 'Check-in', value: profile?.checkInTime || '14:00', icon: '🔑', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'تسجيل المغادرة' : 'Check-out', value: profile?.checkOutTime || '12:00', icon: '🧳', bg: 'bg-[#E6FBF6]' },
        ]}
      />
      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">🏨 {isAr ? 'جدول بيانات الفندق الأساسية' : 'Hotel Details'}</h2>
          <button type="button" onClick={() => setModalOpen(true)} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 py-2 text-xs font-black text-white shadow-xs cursor-pointer">✏️ {isAr ? 'تعديل بيانات الفندق' : 'Edit Hotel'}</button>
        </div>
        <table className="w-full text-xs">
          <tbody className="divide-y divide-[#F1F5F9]">
            {rows.map((r) => (
              <tr key={r.k}>
                <td className="w-1/3 py-3 font-extrabold text-[#64748B]">{r.k}</td>
                <td className="py-3 font-black text-[#0D2447]">{r.v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <DashboardModal open={modalOpen} onClose={() => setModalOpen(false)} maxWidth="max-w-xl" title={isAr ? '✏️ تعديل بيانات الفندق' : 'Edit Hotel Profile'}>
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="mb-1 block font-bold">{isAr ? 'الاسم (عربي)' : 'Name (AR)'}</label><input type="text" value={form.nameAr} onChange={(e) => setForm((p) => ({ ...p, nameAr: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'الاسم (إنجليزي)' : 'Name (EN)'}</label><input type="text" value={form.nameEn} onChange={(e) => setForm((p) => ({ ...p, nameEn: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'التصنيف (نجوم)' : 'Stars'}</label><select value={form.starRating} onChange={(e) => setForm((p) => ({ ...p, starRating: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} نجوم</option>)}</select></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'رقم الاستقبال' : 'Phone'}</label><input type="text" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
          </div>
          <div><label className="mb-1 block font-bold">{isAr ? 'العنوان' : 'Address'}</label><input type="text" value={form.addressAr} onChange={(e) => setForm((p) => ({ ...p, addressAr: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
          <div><label className="mb-1 block font-bold">{isAr ? 'نبذة عن الفندق' : 'Description'}</label><textarea rows={3} value={form.descriptionAr} onChange={(e) => setForm((p) => ({ ...p, descriptionAr: e.target.value }))} className="w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] p-3 outline-none" /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" disabled={saving} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer">{saving ? '...' : isAr ? 'حفظ التغييرات' : 'Save'}</button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}

export function HotelRoomsTab({ isAr, providerCtx, rooms, onUpdated, notify }) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(EMPTY_ROOM);

  const filtered = rooms.filter((r) => !search.trim() || (r.nameAr || '').toLowerCase().includes(search.trim().toLowerCase()));
  const totalUnits = rooms.reduce((s, r) => s + (Number(r.totalUnits) || 0), 0);
  const avgNightly = rooms.length ? Math.round(rooms.reduce((s, r) => s + (Number(r.nightlyPriceEgp) || 0), 0) / rooms.length) : 0;

  const openAdd = () => { setEditingId(null); setForm(EMPTY_ROOM); setModalOpen(true); };
  const openEdit = (rm) => {
    setEditingId(rm.id);
    setForm({
      nameAr: rm.nameAr || '',
      roomCategory: rm.roomCategory || 'deluxe',
      bedDescriptionAr: rm.bedDescriptionAr || 'سرير كينج',
      areaSqm: rm.areaSqm || 48,
      maxOccupancy: rm.maxOccupancy || 3,
      nightlyPriceEgp: rm.nightlyPriceEgp || 5500,
      totalUnits: rm.totalUnits || 6,
      mealPlan: rm.mealPlan || 'إفطار بوفيه مفتوح',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nameAr.trim()) return;
    setSubmitting(true);
    try {
      if (editingId) {
        await hotelProviderApi.updateRoom(editingId, { ...providerCtx, ...form });
        notify(isAr ? 'تم تحديث بيانات الغرفة.' : 'Room updated.');
      } else {
        await hotelProviderApi.createRoomType({ ...providerCtx, ...form });
        notify(isAr ? 'تمت إضافة الغرفة بنجاح.' : 'Room added.');
      }
      setModalOpen(false);
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (rm) => {
    try {
      await hotelProviderApi.updateRoom(rm.id, { ...providerCtx, status: rm.status === 'paused' ? 'active' : 'paused' });
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    }
  };

  const handleDelete = async (id) => {
    try {
      await hotelProviderApi.deleteRoom(id, providerCtx);
      notify(isAr ? 'تم حذف الغرفة.' : 'Room deleted.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    }
  };

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'أنواع الغرف' : 'Room Types', value: rooms.length, icon: '🛏️', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'إجمالي الوحدات' : 'Total Units', value: totalUnits, icon: '🔑', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'غرف متاحة' : 'Active', value: rooms.filter((r) => r.status !== 'paused').length, icon: '✅', bg: 'bg-[#F1ECFF]' },
          { label: isAr ? 'متوسط الليلة' : 'Avg Nightly', value: avgNightly.toLocaleString(isAr ? 'ar-EG' : 'en-US'), unit: 'EGP', icon: '💰', bg: 'bg-[#FFF4E5]' },
        ]}
      />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">🛏️ {isAr ? 'جدول الغرف والأسعار' : 'Rooms & Pricing'}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={isAr ? 'بحث في الغرف...' : 'Search rooms...'} className="h-9 w-48 rounded-full border border-[#DCEBFA] bg-[#F8FBFF] px-3.5 text-xs outline-none" />
            <button type="button" onClick={openAdd} className="flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 text-xs font-black text-white shadow-xs cursor-pointer">+ {isAr ? 'إضافة غرفة / جناح' : 'Add Room'}</button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">{isAr ? 'لا توجد غرف مسجلة حالياً. اضغط «+ إضافة غرفة / جناح» للبدء.' : 'No rooms yet.'}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                  <th className="py-2.5 text-start">{isAr ? 'الغرفة / الجناح' : 'Room'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الفئة' : 'Category'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'المساحة / السعة' : 'Specs'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الوحدات' : 'Units'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'السعر / ليلة' : 'Nightly'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                  <th className="py-2.5 text-end">{isAr ? 'إجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filtered.map((rm) => {
                  const cat = ROOM_CATS[rm.roomCategory] || ROOM_CATS.deluxe;
                  return (
                    <tr key={rm.id} className="hover:bg-[#F8FBFF]/80">
                      <td className="py-3">
                        <div className="font-black text-[#0D2447]">{rm.nameAr}</div>
                        <div className="text-[10.5px] text-[#64748B]">{rm.bedDescriptionAr} • {rm.mealPlan}</div>
                      </td>
                      <td className="py-3 font-semibold text-[#475569]">{isAr ? cat.ar : cat.en}</td>
                      <td className="py-3 text-[#64748B]">{rm.areaSqm} م² • 👥 {rm.maxOccupancy}</td>
                      <td className="py-3 font-bold">{rm.totalUnits}</td>
                      <td className="py-3 font-black text-[#00806B]">{Number(rm.nightlyPriceEgp).toLocaleString(isAr ? 'ar-EG' : 'en-US')} ج.م</td>
                      <td className="py-3"><span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${rm.status !== 'paused' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>{rm.status !== 'paused' ? (isAr ? 'متاحة' : 'Active') : (isAr ? 'متوقفة' : 'Paused')}</span></td>
                      <td className="py-3 text-end">
                        <div className="inline-flex gap-1.5">
                          <button type="button" onClick={() => toggleStatus(rm)} className="rounded-lg border border-[#DCEBFA] bg-white px-2 py-1 text-[10px] font-extrabold text-[#0077CC] cursor-pointer">{rm.status !== 'paused' ? (isAr ? 'إيقاف' : 'Pause') : (isAr ? 'تفعيل' : 'Enable')}</button>
                          <button type="button" onClick={() => openEdit(rm)} className="rounded-lg border border-[#DCEBFA] bg-white px-2 py-1 text-[10px] font-extrabold cursor-pointer">✏️ {isAr ? 'تعديل' : 'Edit'}</button>
                          <button type="button" onClick={() => handleDelete(rm.id)} className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-extrabold text-rose-600 cursor-pointer">🗑</button>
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

      <DashboardModal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? (isAr ? '✏️ تعديل الغرفة' : 'Edit Room') : (isAr ? '+ إضافة غرفة أو جناح جديد' : 'Add Room')}>
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="mb-1 block font-bold">{isAr ? 'اسم الغرفة / الجناح *' : 'Room Name *'}</label><input type="text" required value={form.nameAr} onChange={(e) => setForm((p) => ({ ...p, nameAr: e.target.value }))} placeholder="جناح بانوراما مطل على النيل" className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'الفئة' : 'Category'}</label><select value={form.roomCategory} onChange={(e) => setForm((p) => ({ ...p, roomCategory: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none"><option value="deluxe">{isAr ? 'غرفة ديلوكس' : 'Deluxe'}</option><option value="suite">{isAr ? 'جناح فاخر' : 'Suite'}</option><option value="standard">{isAr ? 'غرفة عادية' : 'Standard'}</option></select></div>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div><label className="mb-1 block font-bold">{isAr ? 'السعر / ليلة (ج.م)' : 'Nightly EGP'}</label><input type="number" min={100} value={form.nightlyPriceEgp} onChange={(e) => setForm((p) => ({ ...p, nightlyPriceEgp: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'عدد الوحدات' : 'Units'}</label><input type="number" min={1} value={form.totalUnits} onChange={(e) => setForm((p) => ({ ...p, totalUnits: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'المساحة (م²)' : 'Area sqm'}</label><input type="number" min={15} value={form.areaSqm} onChange={(e) => setForm((p) => ({ ...p, areaSqm: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="mb-1 block font-bold">{isAr ? 'نوع السرير' : 'Bed Type'}</label><input type="text" value={form.bedDescriptionAr} onChange={(e) => setForm((p) => ({ ...p, bedDescriptionAr: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'خطة الوجبات' : 'Meal Plan'}</label><input type="text" value={form.mealPlan} onChange={(e) => setForm((p) => ({ ...p, mealPlan: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" disabled={submitting} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer">{submitting ? '...' : editingId ? (isAr ? 'حفظ' : 'Save') : (isAr ? '+ نشر الغرفة' : '+ Publish')}</button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}

export function HotelBookingsTab({ isAr, providerCtx, bookings, rooms, onUpdated, notify }) {
  const [filter, setFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    guestName: '',
    guestPhone: '',
    roomName: rooms[0]?.nameAr || 'غرفة ديلوكس مطلة على النيل',
    roomCategory: 'deluxe',
    checkIn: new Date().toISOString().slice(0, 10),
    nights: 2,
    guestsCount: 2,
    amountEgp: 11000,
  });

  const filtered = filter === 'all' ? bookings : bookings.filter((b) => b.status === filter);
  const confirmedCount = bookings.filter((b) => b.status === 'confirmed' || b.status === 'completed').length;
  const pendingCount = bookings.filter((b) => b.status === 'pending').length;
  const totalRev = bookings.filter((b) => b.status !== 'cancelled').reduce((s, b) => s + (Number(b.amountEgp) || 0), 0);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.guestName.trim()) return;
    setSubmitting(true);
    try {
      await hotelProviderApi.addBooking({ ...providerCtx, ...form });
      setModalOpen(false);
      setForm((p) => ({ ...p, guestName: '', guestPhone: '' }));
      notify(isAr ? 'تم تسجيل حجز النزيل بنجاح.' : 'Booking recorded.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatus = async (id, status) => {
    try {
      await hotelProviderApi.updateBookingStatus(id, { ...providerCtx, status });
      notify(isAr ? 'تم تحديث حالة الحجز.' : 'Status updated.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    }
  };

  const badge = (st) => {
    if (st === 'completed') return { cls: 'bg-sky-50 text-sky-700 border-sky-200', ar: 'مكتمل', en: 'Completed' };
    if (st === 'cancelled') return { cls: 'bg-rose-50 text-rose-700 border-rose-200', ar: 'ملغي', en: 'Cancelled' };
    if (st === 'pending') return { cls: 'bg-amber-50 text-amber-700 border-amber-200', ar: 'قيد الانتظار', en: 'Pending' };
    return { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', ar: 'مؤكدة', en: 'Confirmed' };
  };

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'إجمالي الحجوزات' : 'Total', value: bookings.length, icon: '📅', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'المؤكدة' : 'Confirmed', value: confirmedCount, icon: '✅', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'قيد الانتظار' : 'Pending', value: pendingCount, icon: '⏳', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'إجمالي الإيرادات' : 'Revenue', value: totalRev.toLocaleString(isAr ? 'ar-EG' : 'en-US'), unit: 'EGP', icon: '💰', bg: 'bg-[#F1ECFF]' },
        ]}
      />
      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {[{ id: 'all', ar: 'الكل', en: 'All' }, { id: 'pending', ar: 'قيد الانتظار', en: 'Pending' }, { id: 'confirmed', ar: 'مؤكدة', en: 'Confirmed' }, { id: 'completed', ar: 'مكتملة', en: 'Completed' }, { id: 'cancelled', ar: 'ملغاة', en: 'Cancelled' }].map((f) => (
              <button key={f.id} type="button" onClick={() => setFilter(f.id)} className={`rounded-full px-3 py-1.5 text-[11px] font-extrabold cursor-pointer ${filter === f.id ? 'bg-[#0099FF] text-white' : 'bg-[#EEF5FC] text-[#475569]'}`}>{isAr ? f.ar : f.en}</button>
            ))}
          </div>
          <button type="button" onClick={() => setModalOpen(true)} className="flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 text-xs font-black text-white shadow-xs cursor-pointer">+ {isAr ? 'تسجيل حجز جديد' : 'Add Booking'}</button>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">{isAr ? 'لا توجد حجوزات مطابقة حالياً.' : 'No bookings found.'}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                  <th className="py-2.5 text-start">#</th>
                  <th className="py-2.5 text-start">{isAr ? 'النزيل' : 'Guest'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الغرفة' : 'Room'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الدخول / الليالي' : 'Stay'}</th>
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
                      <td className="py-3"><div className="font-black text-[#0D2447]">{b.guestName}</div>{b.guestPhone && <div className="text-[10.5px] text-[#64748B]">{b.guestPhone}</div>}</td>
                      <td className="py-3 font-semibold text-[#475569]">{b.roomName}</td>
                      <td className="py-3 text-[#64748B]">{b.checkIn} • {b.nights} {isAr ? 'ليالي' : 'nights'}</td>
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

      <DashboardModal open={modalOpen} onClose={() => setModalOpen(false)} title={isAr ? '+ تسجيل حجز فندقي جديد' : '+ New Hotel Booking'}>
        <form onSubmit={handleAdd} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="mb-1 block font-bold">{isAr ? 'اسم النزيل *' : 'Guest *'}</label><input type="text" required value={form.guestName} onChange={(e) => setForm((p) => ({ ...p, guestName: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'رقم الهاتف' : 'Phone'}</label><input type="text" value={form.guestPhone} onChange={(e) => setForm((p) => ({ ...p, guestPhone: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="mb-1 block font-bold">{isAr ? 'الغرفة' : 'Room'}</label><input type="text" value={form.roomName} onChange={(e) => setForm((p) => ({ ...p, roomName: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'الفئة' : 'Category'}</label><select value={form.roomCategory} onChange={(e) => setForm((p) => ({ ...p, roomCategory: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none"><option value="deluxe">{isAr ? 'غرفة ديلوكس' : 'Deluxe'}</option><option value="suite">{isAr ? 'جناح فاخر' : 'Suite'}</option><option value="standard">{isAr ? 'غرفة عادية' : 'Standard'}</option></select></div>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div><label className="mb-1 block font-bold">{isAr ? 'تاريخ الدخول' : 'Check-in'}</label><input type="date" value={form.checkIn} onChange={(e) => setForm((p) => ({ ...p, checkIn: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'الليالي' : 'Nights'}</label><input type="number" min={1} value={form.nights} onChange={(e) => setForm((p) => ({ ...p, nights: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'الإجمالي (ج.م)' : 'Total'}</label><input type="number" min={0} value={form.amountEgp} onChange={(e) => setForm((p) => ({ ...p, amountEgp: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" /></div>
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

export function HotelAmenitiesTab({ isAr, providerCtx, amenities, onUpdated, notify }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ nameAr: '', categoryAr: 'مرافق ترفيهية', isFree: true, extraPriceEgp: 0 });

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.nameAr.trim()) return;
    setSubmitting(true);
    try {
      await hotelProviderApi.addAmenity({ ...providerCtx, ...form });
      setModalOpen(false);
      setForm({ nameAr: '', categoryAr: 'مرافق ترفيهية', isFree: true, extraPriceEgp: 0 });
      notify(isAr ? 'تمت إضافة المرفق بنجاح.' : 'Amenity added.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try { await hotelProviderApi.deleteAmenity(id, providerCtx); await onUpdated(); } catch (err) { notify(err.message, true); }
  };

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'إجمالي المرافق' : 'Total', value: amenities.length, icon: '🏊', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'خدمات مجانية' : 'Complimentary', value: amenities.filter((a) => a.isFree).length, icon: '✅', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'خدمات إضافية' : 'Paid Add-ons', value: amenities.filter((a) => !a.isFree).length, icon: '💎', bg: 'bg-[#FFF4E5]' },
        ]}
      />
      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">🏊 {isAr ? 'جدول الخدمات والمرافق الفندقية' : 'Hotel Amenities & Services'}</h2>
          <button type="button" onClick={() => setModalOpen(true)} className="flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 text-xs font-black text-white shadow-xs cursor-pointer">+ {isAr ? 'إضافة خدمة / مرفق' : 'Add Amenity'}</button>
        </div>
        {amenities.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">{isAr ? 'أضف مرافق الفندق (مسبح، سبا، واي فاي، توصيل للمطار) لتظهر للنزلاء.' : 'No amenities added yet.'}</div>
        ) : (
          <table className="w-full text-xs">
            <thead><tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]"><th className="py-2.5 text-start">{isAr ? 'المرفق / الخدمة' : 'Amenity'}</th><th className="py-2.5 text-start">{isAr ? 'التصنيف' : 'Category'}</th><th className="py-2.5 text-start">{isAr ? 'التكلفة' : 'Pricing'}</th><th className="py-2.5 text-end">{isAr ? 'إجراء' : 'Action'}</th></tr></thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {amenities.map((a) => (
                <tr key={a.id}>
                  <td className="py-3 font-black text-[#0D2447]">{a.nameAr}</td>
                  <td className="py-3 text-[#475569]">{a.categoryAr}</td>
                  <td className="py-3 font-bold text-[#00806B]">{a.isFree ? (isAr ? 'مجاني للنزلاء' : 'Free') : `${a.extraPriceEgp} ج.م`}</td>
                  <td className="py-3 text-end"><button type="button" onClick={() => handleDelete(a.id)} className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-extrabold text-rose-600 cursor-pointer">🗑</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <DashboardModal open={modalOpen} onClose={() => setModalOpen(false)} title={isAr ? '+ إضافة خدمة أو مرفق فندقي' : '+ Add Hotel Amenity'}>
        <form onSubmit={handleAdd} className="space-y-3 text-xs">
          <div><label className="mb-1 block font-bold">{isAr ? 'اسم الخدمة / المرفق *' : 'Name *'}</label><input type="text" required value={form.nameAr} onChange={(e) => setForm((p) => ({ ...p, nameAr: e.target.value }))} placeholder="مسبح إنفينيتي مطل على النيل" className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="mb-1 block font-bold">{isAr ? 'التصنيف' : 'Category'}</label><input type="text" value={form.categoryAr} onChange={(e) => setForm((p) => ({ ...p, categoryAr: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'التسعير' : 'Pricing'}</label><select value={form.isFree ? 'free' : 'paid'} onChange={(e) => setForm((p) => ({ ...p, isFree: e.target.value === 'free' }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none"><option value="free">{isAr ? 'مجاني' : 'Free'}</option><option value="paid">{isAr ? 'برسوم إضافية' : 'Paid'}</option></select></div>
          </div>
          {!form.isFree && <div><label className="mb-1 block font-bold">{isAr ? 'السعر (ج.م)' : 'Price'}</label><input type="number" min={0} value={form.extraPriceEgp} onChange={(e) => setForm((p) => ({ ...p, extraPriceEgp: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" disabled={submitting} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer">{submitting ? '...' : isAr ? '+ إضافة' : '+ Add'}</button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}

export function HotelCustomersTab({ isAr, bookings }) {
  const map = new Map();
  bookings.forEach((b) => {
    const key = b.guestName || b.reference;
    const prev = map.get(key) || { name: b.guestName, phone: b.guestPhone || '—', stays: 0, nights: 0, spent: 0 };
    prev.stays += 1;
    prev.nights += Number(b.nights) || 1;
    prev.spent += Number(b.amountEgp) || 0;
    map.set(key, prev);
  });
  const guests = Array.from(map.values());

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'إجمالي النزلاء' : 'Total Guests', value: guests.length, icon: '👥', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'نزلاء متكررون' : 'Repeat Guests', value: guests.filter((g) => g.stays > 1).length, icon: '⭐', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'إجمالي الليالي' : 'Total Nights', value: guests.reduce((s, g) => s + g.nights, 0), icon: '🌙', bg: 'bg-[#E6FBF6]' },
        ]}
      />
      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <h2 className="mb-4 text-sm sm:text-base font-black text-[#0D2447]">👥 {isAr ? 'جدول النزلاء والعملاء' : 'Guests Directory'}</h2>
        {guests.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">{isAr ? 'سيظهر سجل النزلاء تلقائياً مع أول حجز.' : 'No guests yet.'}</div>
        ) : (
          <table className="w-full text-xs">
            <thead><tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]"><th className="py-2.5 text-start">{isAr ? 'النزيل' : 'Guest'}</th><th className="py-2.5 text-start">{isAr ? 'الهاتف' : 'Phone'}</th><th className="py-2.5 text-start">{isAr ? 'عدد الإقامات' : 'Stays'}</th><th className="py-2.5 text-start">{isAr ? 'الليالي' : 'Nights'}</th><th className="py-2.5 text-end">{isAr ? 'إجمالي الإنفاق' : 'Spent'}</th></tr></thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {guests.map((g, i) => (
                <tr key={i}><td className="py-3 font-black text-[#0D2447]">{g.name}</td><td className="py-3 text-[#64748B]">{g.phone}</td><td className="py-3 font-bold">{g.stays}</td><td className="py-3 font-bold">{g.nights}</td><td className="py-3 text-end font-black text-[#00806B]">{g.spent.toLocaleString(isAr ? 'ar-EG' : 'en-US')} ج.م</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export function HotelReviewsTab({ isAr, providerCtx, reviews, stats, onUpdated, notify }) {
  const [replyRv, setReplyRv] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  const handleReply = async (e) => {
    e.preventDefault();
    if (!replyRv || !replyText.trim()) return;
    setSending(true);
    try {
      await hotelProviderApi.replyToReview(replyRv.id, { ...providerCtx, replyText });
      setReplyRv(null);
      setReplyText('');
      notify(isAr ? 'تم إرسال الرد على التقييم.' : 'Reply posted.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'متوسط التقييم' : 'Avg Rating', value: stats.avgRating || '—', unit: '/ 5', icon: '⭐', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'إجمالي التقييمات' : 'Total Reviews', value: reviews.length, icon: '💬', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'تم الرد عليها' : 'Replied', value: reviews.filter((r) => r.replyText).length, icon: '✅', bg: 'bg-[#E6FBF6]' },
        ]}
      />
      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <h2 className="mb-4 text-sm sm:text-base font-black text-[#0D2447]">⭐ {isAr ? 'جدول تقييمات ومراجعات النزلاء' : 'Guest Reviews'}</h2>
        {reviews.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">{isAr ? 'لا توجد تقييمات حتى الآن.' : 'No reviews yet.'}</div>
        ) : (
          <table className="w-full text-xs">
            <thead><tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]"><th className="py-2.5 text-start">{isAr ? 'النزيل' : 'Guest'}</th><th className="py-2.5 text-start">{isAr ? 'التقييم' : 'Rating'}</th><th className="py-2.5 text-start">{isAr ? 'التعليق' : 'Comment'}</th><th className="py-2.5 text-start">{isAr ? 'الرد' : 'Reply'}</th><th className="py-2.5 text-end">{isAr ? 'إجراء' : 'Action'}</th></tr></thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {reviews.map((rv) => (
                <tr key={rv.id}><td className="py-3 font-black">{rv.guestName}</td><td className="py-3 text-amber-500 font-black">{'★'.repeat(rv.rating || 5)}</td><td className="py-3 text-[#475569]">{rv.comment}</td><td className="py-3 text-[#0077CC]">{rv.replyText || '—'}</td><td className="py-3 text-end"><button type="button" onClick={() => { setReplyRv(rv); setReplyText(rv.replyText || ''); }} className="rounded-lg border border-[#DCEBFA] bg-white px-2.5 py-1 text-[10px] font-extrabold text-[#0077CC] cursor-pointer">💬 {isAr ? 'رد' : 'Reply'}</button></td></tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <DashboardModal open={Boolean(replyRv)} onClose={() => setReplyRv(null)} title={isAr ? '💬 الرد على تقييم النزيل' : 'Reply to Review'}>
        <form onSubmit={handleReply} className="space-y-3 text-xs">
          <textarea rows={4} required value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder={isAr ? 'اكتب رد إدارة الفندق...' : 'Write reply...'} className="w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] p-3 outline-none" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReplyRv(null)} className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" disabled={sending} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer">{sending ? '...' : isAr ? 'إرسال الرد' : 'Send'}</button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}

export function HotelOffersTab({ isAr, providerCtx, offers, onUpdated, notify }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ titleAr: '', code: '', discountType: 'percent', discountValue: 15, validUntil: '' });

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.titleAr.trim()) return;
    setSubmitting(true);
    try {
      await hotelProviderApi.addOffer({ ...providerCtx, ...form });
      setModalOpen(false);
      setForm({ titleAr: '', code: '', discountType: 'percent', discountValue: 15, validUntil: '' });
      notify(isAr ? 'تم إطلاق العرض بنجاح.' : 'Offer created.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'إجمالي العروض' : 'Total Offers', value: offers.length, icon: '🏷️', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'عروض نشطة' : 'Active', value: offers.filter((o) => o.active).length, icon: '✅', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'متوقفة' : 'Paused', value: offers.filter((o) => !o.active).length, icon: '⏸️', bg: 'bg-[#FFF4E5]' },
        ]}
      />
      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">🏷️ {isAr ? 'جدول العروض والخصومات الفندقية' : 'Hotel Offers & Discounts'}</h2>
          <button type="button" onClick={() => setModalOpen(true)} className="flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 text-xs font-black text-white shadow-xs cursor-pointer">+ {isAr ? 'إضافة عرض جديد' : 'Add Offer'}</button>
        </div>
        {offers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">{isAr ? 'لا توجد عروض حالياً.' : 'No offers yet.'}</div>
        ) : (
          <table className="w-full text-xs">
            <thead><tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]"><th className="py-2.5 text-start">{isAr ? 'العرض' : 'Offer'}</th><th className="py-2.5 text-start">{isAr ? 'الكود' : 'Code'}</th><th className="py-2.5 text-start">{isAr ? 'الخصم' : 'Discount'}</th><th className="py-2.5 text-start">{isAr ? 'الحالة' : 'Status'}</th><th className="py-2.5 text-end">{isAr ? 'إجراء' : 'Action'}</th></tr></thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {offers.map((o) => (
                <tr key={o.id}>
                  <td className="py-3 font-black">{o.titleAr}</td>
                  <td className="py-3"><span className="rounded-lg bg-[#0D2447] px-2 py-0.5 font-mono text-[10.5px] font-black text-white">{o.code}</span></td>
                  <td className="py-3 font-black text-[#00806B]">{o.discountType === 'percent' ? `${o.discountValue}%` : `${o.discountValue} ج.م`}</td>
                  <td className="py-3"><span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${o.active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>{o.active ? (isAr ? 'نشط' : 'Active') : (isAr ? 'متوقف' : 'Paused')}</span></td>
                  <td className="py-3 text-end">
                    <div className="inline-flex gap-1.5">
                      <button type="button" onClick={async () => { await hotelProviderApi.updateOffer(o.id, { ...providerCtx, active: !o.active }); await onUpdated(); }} className="rounded-lg border border-[#DCEBFA] bg-white px-2 py-1 text-[10px] font-extrabold text-[#0077CC] cursor-pointer">{o.active ? (isAr ? 'إيقاف' : 'Pause') : (isAr ? 'تفعيل' : 'Activate')}</button>
                      <button type="button" onClick={async () => { await hotelProviderApi.deleteOffer(o.id, providerCtx); await onUpdated(); }} className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-extrabold text-rose-600 cursor-pointer">🗑</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <DashboardModal open={modalOpen} onClose={() => setModalOpen(false)} title={isAr ? '+ إضافة عرض فندقي جديد' : '+ Add Hotel Offer'}>
        <form onSubmit={handleAdd} className="space-y-3 text-xs">
          <div><label className="mb-1 block font-bold">{isAr ? 'عنوان العرض *' : 'Title *'}</label><input type="text" required value={form.titleAr} onChange={(e) => setForm((p) => ({ ...p, titleAr: e.target.value }))} placeholder="خصم 20% على إقامة 3 ليالي" className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
          <div className="grid grid-cols-3 gap-2.5">
            <div><label className="mb-1 block font-bold">{isAr ? 'الكود' : 'Code'}</label><input type="text" value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))} placeholder="STAY20" className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 font-mono uppercase outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'النوع' : 'Type'}</label><select value={form.discountType} onChange={(e) => setForm((p) => ({ ...p, discountType: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2 outline-none"><option value="percent">%</option><option value="fixed">ج.م</option></select></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'القيمة' : 'Value'}</label><input type="number" min={1} value={form.discountValue} onChange={(e) => setForm((p) => ({ ...p, discountValue: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" disabled={submitting} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer">{submitting ? '...' : isAr ? '+ إطلاق العرض' : '+ Launch'}</button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}

export function HotelReportsTab({ isAr, stats, bookings, rooms }) {
  const exportExcel = () => {
    const headers = ['Reference', 'Guest', 'Room', 'CheckIn', 'Nights', 'AmountEGP', 'Status'];
    const rows = bookings.map((b) => [b.reference, b.guestName, b.roomName, b.checkIn, b.nights, b.amountEgp || 0, b.status]);
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `travora-hotel-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'إجمالي الإيرادات' : 'Revenue', value: Number(stats.totalRevenueEgp || 0).toLocaleString(isAr ? 'ar-EG' : 'en-US'), unit: 'EGP', icon: '💰', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'إجمالي الحجوزات' : 'Bookings', value: bookings.length, icon: '📅', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'الوحدات الفندقية' : 'Units', value: stats.totalUnits || 0, icon: '🛏️', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'متوسط التقييم' : 'Rating', value: stats.avgRating || '—', icon: '⭐', bg: 'bg-[#F1ECFF]' },
        ]}
      />
      <ProviderAreaChart titleAr="أداء الحجوزات والإيرادات" titleEn="Bookings & Revenue Performance" metricLabelAr="ج.م إجمالي الإيرادات" metricLabelEn="EGP Revenue" totalValue={stats.totalRevenueEgp || 0} />
      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">📊 {isAr ? 'ملخص الأداء الفندقي' : 'Hotel KPIs'}</h2>
          <button type="button" onClick={exportExcel} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 py-2 text-xs font-black text-white shadow-xs cursor-pointer">⬇ {isAr ? 'تصدير ملف Excel' : 'Export Excel'}</button>
        </div>
        <table className="w-full text-xs">
          <tbody className="divide-y divide-[#F1F5F9]">
            <tr><td className="py-3 font-extrabold text-[#64748B]">{isAr ? 'أنواع الغرف النشطة' : 'Active Room Types'}</td><td className="py-3 font-black">{rooms.filter((r) => r.status !== 'paused').length}</td></tr>
            <tr><td className="py-3 font-extrabold text-[#64748B]">{isAr ? 'النزلاء النشطين' : 'Active Guests'}</td><td className="py-3 font-black">{stats.activeGuestsCount || 0}</td></tr>
            <tr><td className="py-3 font-extrabold text-[#64748B]">{isAr ? 'العروض النشطة' : 'Active Offers'}</td><td className="py-3 font-black">{stats.activeOffersCount || 0}</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function HotelSettingsTab({ isAr, providerCtx, settings, onUpdated, notify }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    checkInTime: settings?.checkInTime || '14:00',
    checkOutTime: settings?.checkOutTime || '12:00',
    cancellationHours: settings?.cancellationHours ?? 24,
    instantBooking: settings?.instantBooking ?? true,
    autoConfirm: settings?.autoConfirm ?? false,
    notifyNewBooking: settings?.notifyNewBooking ?? true,
    notifyEmail: settings?.notifyEmail ?? true,
  });

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await hotelProviderApi.updateSettings({ ...providerCtx, ...form });
      setModalOpen(false);
      notify(isAr ? 'تم حفظ الإعدادات بنجاح.' : 'Settings saved.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'تسجيل الدخول' : 'Check-in', value: settings?.checkInTime || '14:00', icon: '🔑', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'المغادرة' : 'Check-out', value: settings?.checkOutTime || '12:00', icon: '🧳', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'مهلة الإلغاء' : 'Cancel Window', value: settings?.cancellationHours || 24, unit: isAr ? 'ساعة' : 'hrs', icon: '⏱️', bg: 'bg-[#FFF4E5]' },
        ]}
      />
      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">⚙️ {isAr ? 'جدول إعدادات الفندق' : 'Hotel Settings'}</h2>
          <button type="button" onClick={() => setModalOpen(true)} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 py-2 text-xs font-black text-white shadow-xs cursor-pointer">⚙️ {isAr ? 'تعديل الإعدادات' : 'Edit Settings'}</button>
        </div>
        <table className="w-full text-xs">
          <tbody className="divide-y divide-[#F1F5F9]">
            <tr><td className="w-1/3 py-3 font-extrabold text-[#64748B]">{isAr ? 'الحجز الفوري' : 'Instant Booking'}</td><td className="py-3 font-black">{settings?.instantBooking !== false ? (isAr ? 'مفعّل' : 'On') : (isAr ? 'معطّل' : 'Off')}</td></tr>
            <tr><td className="py-3 font-extrabold text-[#64748B]">{isAr ? 'التأكيد التلقائي' : 'Auto Confirm'}</td><td className="py-3 font-black">{settings?.autoConfirm ? (isAr ? 'مفعّل' : 'On') : (isAr ? 'يدوي' : 'Manual')}</td></tr>
            <tr><td className="py-3 font-extrabold text-[#64748B]">{isAr ? 'تنبيهات الحجز' : 'Booking Alerts'}</td><td className="py-3 font-black">{settings?.notifyNewBooking !== false ? (isAr ? 'مفعّلة' : 'On') : (isAr ? 'معطّلة' : 'Off')}</td></tr>
          </tbody>
        </table>
      </div>

      <DashboardModal open={modalOpen} onClose={() => setModalOpen(false)} title={isAr ? '⚙️ تعديل إعدادات الفندق' : 'Edit Hotel Settings'}>
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-2.5">
            <div><label className="mb-1 block font-bold">{isAr ? 'الدخول' : 'Check-in'}</label><input type="text" value={form.checkInTime} onChange={(e) => setForm((p) => ({ ...p, checkInTime: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'المغادرة' : 'Check-out'}</label><input type="text" value={form.checkOutTime} onChange={(e) => setForm((p) => ({ ...p, checkOutTime: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'الإلغاء (ساعة)' : 'Cancel hrs'}</label><input type="number" min={0} value={form.cancellationHours} onChange={(e) => setForm((p) => ({ ...p, cancellationHours: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" /></div>
          </div>
          {[
            { key: 'instantBooking', ar: 'تفعيل الحجز الفوري عبر ترافورا', en: 'Instant Booking' },
            { key: 'autoConfirm', ar: 'تأكيد الحجوزات تلقائياً', en: 'Auto Confirm' },
            { key: 'notifyNewBooking', ar: 'تنبيه فوري عند وصول حجز جديد', en: 'Booking Alerts' },
            { key: 'notifyEmail', ar: 'ملخص يومي عبر البريد الإلكتروني', en: 'Daily Email Summary' },
          ].map((item) => (
            <label key={item.key} className="flex items-center justify-between rounded-xl border border-[#E3EEF8] bg-[#F8FBFF] px-3 py-2 cursor-pointer">
              <span className="font-bold">{isAr ? item.ar : item.en}</span>
              <input type="checkbox" checked={Boolean(form[item.key])} onChange={(e) => setForm((p) => ({ ...p, [item.key]: e.target.checked }))} className="h-4 w-4 accent-[#0099FF]" />
            </label>
          ))}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" disabled={saving} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer">{saving ? '...' : isAr ? 'حفظ' : 'Save'}</button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}
