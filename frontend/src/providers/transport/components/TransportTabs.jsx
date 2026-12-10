import { useState } from 'react';
import { DashboardModal, DashboardStatsStrip } from '../../../shared/components/DashboardModal';
import { ProviderAreaChart } from '../../../shared/components/ProviderDashboardShell';
import { transportProviderApi } from '../api/transportApi';

const CATEGORY_LABEL = {
  sedan: { ar: 'سيارة سيدان', en: 'Sedan' },
  van: { ar: 'ميني فان', en: 'Minivan' },
  bus: { ar: 'باص سياحي', en: 'Tourist Bus' },
};

const EMPTY_VEHICLE = {
  nameAr: '',
  vehicleCategory: 'van',
  seats: 7,
  luggageCapacity: 6,
  priceEgp: 2200,
  cityAr: 'القاهرة',
  plateNumber: '',
  driverName: '',
};

export function TransportBookingsTab({ isAr, providerCtx, bookings, fleet, onUpdated, notify }) {
  const [filter, setFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    customerName: '',
    customerPhone: '',
    vehicleName: fleet[0]?.nameAr || 'مرسيدس فيتو VIP',
    vehicleCategory: 'van',
    routeLabel: 'مطار القاهرة ← الفندق',
    tripDate: new Date().toISOString().slice(0, 10),
    passengers: 4,
    amountEgp: 1800,
  });

  const filtered = filter === 'all' ? bookings : bookings.filter((b) => b.status === filter);
  const activeCount = bookings.filter((b) => b.status === 'confirmed' || b.status === 'pending').length;
  const completedCount = bookings.filter((b) => b.status === 'completed').length;
  const totalRev = bookings.filter((b) => b.status !== 'cancelled').reduce((s, b) => s + (Number(b.amountEgp) || 0), 0);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.customerName.trim()) return;
    setSubmitting(true);
    try {
      await transportProviderApi.addBooking({ ...providerCtx, ...form });
      setModalOpen(false);
      setForm((p) => ({ ...p, customerName: '', customerPhone: '' }));
      notify(isAr ? 'تم تسجيل حجز النقل بنجاح.' : 'Booking recorded.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatus = async (id, status) => {
    try {
      await transportProviderApi.updateBookingStatus(id, { ...providerCtx, status });
      notify(isAr ? 'تم تحديث حالة الحجز.' : 'Status updated.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    }
  };

  const badge = (st) => {
    if (st === 'completed') return { cls: 'bg-sky-50 text-sky-700 border-sky-200', ar: 'مكتملة', en: 'Completed' };
    if (st === 'cancelled') return { cls: 'bg-rose-50 text-rose-700 border-rose-200', ar: 'ملغاة', en: 'Cancelled' };
    if (st === 'pending') return { cls: 'bg-amber-50 text-amber-700 border-amber-200', ar: 'قيد الانتظار', en: 'Pending' };
    return { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', ar: 'مؤكدة', en: 'Confirmed' };
  };

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'إجمالي الحجوزات' : 'Total Bookings', value: bookings.length, icon: '📅', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'حجوزات نشطة' : 'Active', value: activeCount, icon: '⏳', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'رحلات مكتملة' : 'Completed', value: completedCount, icon: '✅', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'إجمالي الإيرادات' : 'Revenue', value: totalRev.toLocaleString(isAr ? 'ar-EG' : 'en-US'), unit: 'EGP', icon: '💰', bg: 'bg-[#F1ECFF]' },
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
              <button key={f.id} type="button" onClick={() => setFilter(f.id)} className={`rounded-full px-3 py-1.5 text-[11px] font-extrabold cursor-pointer ${filter === f.id ? 'bg-[#0099FF] text-white' : 'bg-[#EEF5FC] text-[#475569]'}`}>
                {isAr ? f.ar : f.en}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setModalOpen(true)} className="flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 text-xs font-black text-white shadow-xs cursor-pointer">+ {isAr ? 'تسجيل حجز جديد' : 'Add Booking'}</button>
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
                  <th className="py-2.5 text-start">{isAr ? 'العميل' : 'Customer'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'المركبة' : 'Vehicle'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'المسار' : 'Route'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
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
                        <div className="font-black text-[#0D2447]">{b.customerName}</div>
                        {b.customerPhone && <div className="text-[10.5px] text-[#64748B]">{b.customerPhone}</div>}
                      </td>
                      <td className="py-3 font-bold text-[#475569]">{b.vehicleName}</td>
                      <td className="py-3 text-[#64748B]">{b.routeLabel}</td>
                      <td className="py-3 text-[#64748B]">{b.tripDate}</td>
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

      <DashboardModal open={modalOpen} onClose={() => setModalOpen(false)} title={isAr ? '+ تسجيل حجز نقل جديد' : '+ New Transport Booking'}>
        <form onSubmit={handleAdd} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="mb-1 block font-bold">{isAr ? 'اسم العميل *' : 'Customer *'}</label><input type="text" required value={form.customerName} onChange={(e) => setForm((p) => ({ ...p, customerName: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'رقم الهاتف' : 'Phone'}</label><input type="text" value={form.customerPhone} onChange={(e) => setForm((p) => ({ ...p, customerPhone: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="mb-1 block font-bold">{isAr ? 'اسم المركبة' : 'Vehicle'}</label><input type="text" value={form.vehicleName} onChange={(e) => setForm((p) => ({ ...p, vehicleName: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'الفئة' : 'Category'}</label><select value={form.vehicleCategory} onChange={(e) => setForm((p) => ({ ...p, vehicleCategory: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none"><option value="sedan">{isAr ? 'سيارة سيدان' : 'Sedan'}</option><option value="van">{isAr ? 'ميني فان' : 'Minivan'}</option><option value="bus">{isAr ? 'باص سياحي' : 'Tourist Bus'}</option></select></div>
          </div>
          <div><label className="mb-1 block font-bold">{isAr ? 'المسار / الوجهة' : 'Route'}</label><input type="text" value={form.routeLabel} onChange={(e) => setForm((p) => ({ ...p, routeLabel: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
          <div className="grid grid-cols-3 gap-2.5">
            <div><label className="mb-1 block font-bold">{isAr ? 'التاريخ' : 'Date'}</label><input type="date" value={form.tripDate} onChange={(e) => setForm((p) => ({ ...p, tripDate: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'الركاب' : 'Passengers'}</label><input type="number" min={1} value={form.passengers} onChange={(e) => setForm((p) => ({ ...p, passengers: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'القيمة (ج.م)' : 'Amount'}</label><input type="number" min={0} value={form.amountEgp} onChange={(e) => setForm((p) => ({ ...p, amountEgp: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" /></div>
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

export function TransportFleetTab({ isAr, providerCtx, fleet, onUpdated, notify }) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(EMPTY_VEHICLE);

  const filtered = fleet.filter((v) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (v.nameAr || '').toLowerCase().includes(q) || (v.cityAr || '').toLowerCase().includes(q);
  });

  const availCount = fleet.filter((v) => v.status !== 'maintenance').length;

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_VEHICLE);
    setModalOpen(true);
  };

  const openEdit = (v) => {
    setEditingId(v.id);
    setForm({
      nameAr: v.nameAr || '',
      vehicleCategory: v.vehicleCategory || 'van',
      seats: v.seats || 7,
      luggageCapacity: v.luggageCapacity || 6,
      priceEgp: v.priceEgp || 2200,
      cityAr: v.cityAr || 'القاهرة',
      plateNumber: v.plateNumber || '',
      driverName: v.driverName || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nameAr.trim()) return;
    setSubmitting(true);
    try {
      if (editingId) {
        await transportProviderApi.updateVehicle(editingId, { ...providerCtx, ...form });
        notify(isAr ? 'تم تحديث بيانات المركبة.' : 'Vehicle updated.');
      } else {
        await transportProviderApi.addVehicleService({ ...providerCtx, ...form });
        notify(isAr ? 'تمت إضافة المركبة إلى الأسطول بنجاح.' : 'Vehicle added.');
      }
      setModalOpen(false);
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (v) => {
    try {
      await transportProviderApi.updateVehicle(v.id, {
        ...providerCtx,
        status: v.status === 'maintenance' ? 'available' : 'maintenance',
      });
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    }
  };

  const handleDelete = async (id) => {
    try {
      await transportProviderApi.deleteVehicle(id, providerCtx);
      notify(isAr ? 'تم حذف المركبة.' : 'Vehicle deleted.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    }
  };

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'إجمالي الأسطول' : 'Total Fleet', value: fleet.length, icon: '🚐', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'مركبات متاحة' : 'Available', value: availCount, icon: '✅', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'قيد الصيانة' : 'Maintenance', value: fleet.length - availCount, icon: '🛠️', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'إجمالي المقاعد' : 'Total Seats', value: fleet.reduce((s, v) => s + (Number(v.seats) || 0), 0), icon: '💺', bg: 'bg-[#F1ECFF]' },
        ]}
      />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">🚐 {isAr ? 'جدول أسطول المركبات' : 'Vehicle Fleet Table'}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={isAr ? 'بحث في الأسطول...' : 'Search fleet...'} className="h-9 w-48 rounded-full border border-[#DCEBFA] bg-[#F8FBFF] px-3.5 text-xs outline-none" />
            <button type="button" onClick={openAdd} className="flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 text-xs font-black text-white shadow-xs cursor-pointer">+ {isAr ? 'إضافة مركبة جديدة' : 'Add Vehicle'}</button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">
            {isAr ? 'لم تضف أي مركبات بعد. اضغط «+ إضافة مركبة جديدة» للبدء.' : 'No vehicles yet.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                  <th className="py-2.5 text-start">{isAr ? 'المركبة' : 'Vehicle'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الفئة' : 'Category'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'المدينة' : 'City'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'المقاعد / الحقائب' : 'Capacity'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'السعر' : 'Price'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                  <th className="py-2.5 text-end">{isAr ? 'إجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filtered.map((v) => {
                  const cat = CATEGORY_LABEL[v.vehicleCategory] || CATEGORY_LABEL.van;
                  return (
                    <tr key={v.id} className="hover:bg-[#F8FBFF]/80">
                      <td className="py-3">
                        <div className="font-black text-[#0D2447]">{v.nameAr}</div>
                        {(v.plateNumber || v.driverName) && <div className="text-[10.5px] text-[#64748B]">{v.plateNumber} {v.driverName ? `• ${v.driverName}` : ''}</div>}
                      </td>
                      <td className="py-3 font-semibold text-[#475569]">{isAr ? cat.ar : cat.en}</td>
                      <td className="py-3 text-[#64748B]">{v.cityAr || 'القاهرة'}</td>
                      <td className="py-3 font-bold">👥 {v.seats} • 🧳 {v.luggageCapacity}</td>
                      <td className="py-3 font-black text-[#00806B]">{Number(v.priceEgp || 0).toLocaleString(isAr ? 'ar-EG' : 'en-US')} ج.م</td>
                      <td className="py-3"><span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${v.status !== 'maintenance' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>{v.status !== 'maintenance' ? (isAr ? 'متاحة' : 'Available') : (isAr ? 'صيانة' : 'Maintenance')}</span></td>
                      <td className="py-3 text-end">
                        <div className="inline-flex gap-1.5">
                          <button type="button" onClick={() => toggleStatus(v)} className="rounded-lg border border-[#DCEBFA] bg-white px-2 py-1 text-[10px] font-extrabold text-[#0077CC] cursor-pointer">{v.status !== 'maintenance' ? (isAr ? 'صيانة' : 'Maint.') : (isAr ? 'تفعيل' : 'Ready')}</button>
                          <button type="button" onClick={() => openEdit(v)} className="rounded-lg border border-[#DCEBFA] bg-white px-2 py-1 text-[10px] font-extrabold cursor-pointer">✏️ {isAr ? 'تعديل' : 'Edit'}</button>
                          <button type="button" onClick={() => handleDelete(v.id)} className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-extrabold text-rose-600 cursor-pointer">🗑</button>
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

      <DashboardModal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? (isAr ? '✏️ تعديل المركبة' : 'Edit Vehicle') : (isAr ? '+ إضافة مركبة جديدة للأسطول' : 'Add New Vehicle')}>
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="mb-1 block font-bold">{isAr ? 'اسم / موديل المركبة *' : 'Vehicle Model *'}</label><input type="text" required value={form.nameAr} onChange={(e) => setForm((p) => ({ ...p, nameAr: e.target.value }))} placeholder="مرسيدس فيتو VIP 2026" className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'الفئة' : 'Category'}</label><select value={form.vehicleCategory} onChange={(e) => setForm((p) => ({ ...p, vehicleCategory: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none"><option value="sedan">{isAr ? 'سيارة سيدان' : 'Sedan'}</option><option value="van">{isAr ? 'ميني فان' : 'Minivan'}</option><option value="bus">{isAr ? 'باص سياحي' : 'Tourist Bus'}</option></select></div>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div><label className="mb-1 block font-bold">{isAr ? 'المقاعد' : 'Seats'}</label><input type="number" min={1} value={form.seats} onChange={(e) => setForm((p) => ({ ...p, seats: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'الحقائب' : 'Luggage'}</label><input type="number" min={0} value={form.luggageCapacity} onChange={(e) => setForm((p) => ({ ...p, luggageCapacity: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'السعر (ج.م)' : 'Price'}</label><input type="number" min={100} value={form.priceEgp} onChange={(e) => setForm((p) => ({ ...p, priceEgp: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" /></div>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div><label className="mb-1 block font-bold">{isAr ? 'المدينة' : 'City'}</label><input type="text" value={form.cityAr} onChange={(e) => setForm((p) => ({ ...p, cityAr: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'رقم اللوحة' : 'Plate'}</label><input type="text" value={form.plateNumber} onChange={(e) => setForm((p) => ({ ...p, plateNumber: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'اسم السائق' : 'Driver'}</label><input type="text" value={form.driverName} onChange={(e) => setForm((p) => ({ ...p, driverName: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" disabled={submitting} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer">{submitting ? '...' : editingId ? (isAr ? 'حفظ' : 'Save') : (isAr ? '+ إضافة للأسطول' : '+ Add')}</button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}

export function TransportRoutesTab({ isAr, providerCtx, routes, onUpdated, notify }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ fromCity: '', toCity: '', durationHours: 2, priceEgp: 2400, vehicleClass: 'ميني فان VIP' });

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.fromCity.trim() || !form.toCity.trim()) return;
    setSubmitting(true);
    try {
      await transportProviderApi.addRoute({ ...providerCtx, ...form });
      setModalOpen(false);
      setForm({ fromCity: '', toCity: '', durationHours: 2, priceEgp: 2400, vehicleClass: 'ميني فان VIP' });
      notify(isAr ? 'تمت إضافة خط الرحلة بنجاح.' : 'Route added.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await transportProviderApi.deleteRoute(id, providerCtx);
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    }
  };

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'خطوط الرحلات النشطة' : 'Active Routes', value: routes.length, icon: '📍', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'متوسط السعر' : 'Avg Price', value: routes.length ? Math.round(routes.reduce((s, r) => s + (Number(r.priceEgp) || 0), 0) / routes.length).toLocaleString(isAr ? 'ar-EG' : 'en-US') : 0, unit: 'EGP', icon: '💰', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'التغطية' : 'Coverage', value: isAr ? 'جميع المحافظات' : 'Nationwide', icon: '🗺️', bg: 'bg-[#E6FBF6]' },
        ]}
      />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">📍 {isAr ? 'جدول الرحلات وخطوط التوصيل' : 'Transfers & Routes Table'}</h2>
          <button type="button" onClick={() => setModalOpen(true)} className="flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 text-xs font-black text-white shadow-xs cursor-pointer">+ {isAr ? 'إضافة خط رحلة' : 'Add Route'}</button>
        </div>
        {routes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">{isAr ? 'أضف خطوط التوصيل الثابتة (مثل مطار القاهرة ← شرم الشيخ) ليحجزها المسافرون فوراً.' : 'No routes yet.'}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                  <th className="py-2.5 text-start">{isAr ? 'من' : 'From'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'إلى' : 'To'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'فئة المركبة' : 'Vehicle Class'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'المدة' : 'Duration'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'السعر' : 'Price'}</th>
                  <th className="py-2.5 text-end">{isAr ? 'إجراء' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {routes.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 font-black text-[#0D2447]">{r.fromCity}</td>
                    <td className="py-3 font-black text-[#0077CC]">{r.toCity}</td>
                    <td className="py-3 text-[#475569]">{r.vehicleClass}</td>
                    <td className="py-3 text-[#64748B]">{r.durationHours} {isAr ? 'ساعات' : 'hrs'}</td>
                    <td className="py-3 font-black text-[#00806B]">{Number(r.priceEgp).toLocaleString(isAr ? 'ar-EG' : 'en-US')} ج.م</td>
                    <td className="py-3 text-end"><button type="button" onClick={() => handleDelete(r.id)} className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-extrabold text-rose-600 cursor-pointer">🗑</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DashboardModal open={modalOpen} onClose={() => setModalOpen(false)} title={isAr ? '+ إضافة خط توصيل أو رحلة' : '+ Add Route'}>
        <form onSubmit={handleAdd} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="mb-1 block font-bold">{isAr ? 'نقطة الانطلاق *' : 'From *'}</label><input type="text" required value={form.fromCity} onChange={(e) => setForm((p) => ({ ...p, fromCity: e.target.value }))} placeholder="مطار القاهرة الدولي" className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'الوجهة *' : 'To *'}</label><input type="text" required value={form.toCity} onChange={(e) => setForm((p) => ({ ...p, toCity: e.target.value }))} placeholder="الغردقة / شرم الشيخ" className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div><label className="mb-1 block font-bold">{isAr ? 'الفئة' : 'Class'}</label><input type="text" value={form.vehicleClass} onChange={(e) => setForm((p) => ({ ...p, vehicleClass: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'المدة (ساعة)' : 'Hours'}</label><input type="number" step="0.5" min={0.5} value={form.durationHours} onChange={(e) => setForm((p) => ({ ...p, durationHours: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'السعر (ج.م)' : 'Price'}</label><input type="number" min={100} value={form.priceEgp} onChange={(e) => setForm((p) => ({ ...p, priceEgp: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" disabled={submitting} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer">{submitting ? '...' : isAr ? '+ حفظ الخط' : '+ Save'}</button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}

export function TransportCustomersTab({ isAr, bookings }) {
  const map = new Map();
  bookings.forEach((b) => {
    const key = b.customerName || b.reference;
    const prev = map.get(key) || { name: b.customerName, phone: b.customerPhone || '—', trips: 0, spent: 0, lastDate: b.tripDate };
    prev.trips += 1;
    prev.spent += Number(b.amountEgp) || 0;
    map.set(key, prev);
  });
  const customers = Array.from(map.values());

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'إجمالي العملاء' : 'Total Customers', value: customers.length, icon: '👥', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'عملاء متكررون' : 'Repeat Clients', value: customers.filter((c) => c.trips > 1).length, icon: '⭐', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'إجمالي الرحلات' : 'Total Trips', value: bookings.length, icon: '🚐', bg: 'bg-[#E6FBF6]' },
        ]}
      />
      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <h2 className="mb-4 text-sm sm:text-base font-black text-[#0D2447]">👥 {isAr ? 'جدول العملاء وسجل الرحلات' : 'Customers Directory'}</h2>
        {customers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">{isAr ? 'سيظهر سجل عملائك تلقائياً مع أول حجز.' : 'No customers yet.'}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                  <th className="py-2.5 text-start">{isAr ? 'العميل' : 'Customer'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الهاتف' : 'Phone'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'عدد الرحلات' : 'Trips'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'آخر رحلة' : 'Last Trip'}</th>
                  <th className="py-2.5 text-end">{isAr ? 'إجمالي الإنفاق' : 'Total Spent'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {customers.map((c, idx) => (
                  <tr key={idx}>
                    <td className="py-3 font-black text-[#0D2447]">{c.name}</td>
                    <td className="py-3 text-[#64748B]">{c.phone}</td>
                    <td className="py-3 font-bold">{c.trips}</td>
                    <td className="py-3 text-[#64748B]">{c.lastDate || '—'}</td>
                    <td className="py-3 text-end font-black text-[#00806B]">{c.spent.toLocaleString(isAr ? 'ar-EG' : 'en-US')} ج.م</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function TransportPayoutsTab({ isAr, providerCtx, payouts, stats, onUpdated, notify }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ amountEgp: stats.availableBalanceEgp || 5000, method: 'تحويل بنكي', accountLabel: '' });

  const handleRequest = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await transportProviderApi.requestPayout({ ...providerCtx, ...form });
      setModalOpen(false);
      notify(isAr ? 'تم تقديم طلب سحب الأرباح بنجاح.' : 'Payout requested.');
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
          { label: isAr ? 'الرصيد المتاح للسحب' : 'Available Balance', value: Number(stats.availableBalanceEgp || 0).toLocaleString(isAr ? 'ar-EG' : 'en-US'), unit: 'EGP', icon: '💳', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'قيد التحويل' : 'Pending', value: Number(stats.pendingPayoutEgp || 0).toLocaleString(isAr ? 'ar-EG' : 'en-US'), unit: 'EGP', icon: '⏳', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'تم تحويله' : 'Paid Out', value: Number(stats.paidOutEgp || 0).toLocaleString(isAr ? 'ar-EG' : 'en-US'), unit: 'EGP', icon: '✅', bg: 'bg-[#E8F4FF]' },
        ]}
      />
      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">💳 {isAr ? 'جدول المدفوعات والتحويلات المالية' : 'Payouts & Settlements'}</h2>
          <button type="button" onClick={() => setModalOpen(true)} className="flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 text-xs font-black text-white shadow-xs cursor-pointer">+ {isAr ? 'طلب سحب أرباح' : 'Request Payout'}</button>
        </div>
        {payouts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">{isAr ? 'لا توجد طلبات سحب مسجلة حتى الآن.' : 'No payout requests yet.'}</div>
        ) : (
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                <th className="py-2.5 text-start">{isAr ? 'المرجع' : 'Ref'}</th>
                <th className="py-2.5 text-start">{isAr ? 'المبلغ' : 'Amount'}</th>
                <th className="py-2.5 text-start">{isAr ? 'طريقة التحويل' : 'Method'}</th>
                <th className="py-2.5 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
                <th className="py-2.5 text-start">{isAr ? 'الحالة' : 'Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {payouts.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 font-mono font-black text-[#0099FF]">{p.reference}</td>
                  <td className="py-3 font-black text-[#00806B]">{Number(p.amountEgp).toLocaleString(isAr ? 'ar-EG' : 'en-US')} ج.م</td>
                  <td className="py-3 text-[#475569]">{p.method} • {p.accountLabel}</td>
                  <td className="py-3 text-[#64748B]">{p.createdAt}</td>
                  <td className="py-3"><span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${p.status === 'paid' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>{p.status === 'paid' ? (isAr ? 'تم التحويل' : 'Paid') : (isAr ? 'قيد المراجعة' : 'Pending')}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <DashboardModal open={modalOpen} onClose={() => setModalOpen(false)} title={isAr ? '💳 طلب سحب أرباح جديد' : 'Request Payout'}>
        <form onSubmit={handleRequest} className="space-y-3 text-xs">
          <div><label className="mb-1 block font-bold">{isAr ? 'المبلغ المطلوب (ج.م) *' : 'Amount (EGP) *'}</label><input type="number" min={100} required value={form.amountEgp} onChange={(e) => setForm((p) => ({ ...p, amountEgp: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
          <div><label className="mb-1 block font-bold">{isAr ? 'طريقة التحويل' : 'Method'}</label><select value={form.method} onChange={(e) => setForm((p) => ({ ...p, method: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none"><option value="تحويل بنكي">{isAr ? 'تحويل بنكي (IBAN)' : 'Bank Transfer'}</option><option value="إنستاباي">{isAr ? 'إنستاباي (InstaPay)' : 'InstaPay'}</option><option value="محفظة إلكترونية">{isAr ? 'محفظة إلكترونية' : 'E-Wallet'}</option></select></div>
          <div><label className="mb-1 block font-bold">{isAr ? 'تفاصيل الحساب / رقم المحفظة' : 'Account / Wallet Details'}</label><input type="text" value={form.accountLabel} onChange={(e) => setForm((p) => ({ ...p, accountLabel: e.target.value }))} placeholder="EG..." className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" disabled={submitting} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer">{submitting ? '...' : isAr ? 'تأكيد الطلب' : 'Submit'}</button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}

export function TransportReportsTab({ isAr, stats, bookings, fleet, routes }) {
  const exportExcel = () => {
    const headers = ['Reference', 'Customer', 'Vehicle', 'Route', 'Date', 'Passengers', 'AmountEGP', 'Status'];
    const rows = bookings.map((b) => [b.reference, b.customerName, b.vehicleName, b.routeLabel, b.tripDate, b.passengers, b.amountEgp || 0, b.status]);
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `travora-transport-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'إجمالي الإيرادات' : 'Revenue', value: Number(stats.totalRevenueEgp || 0).toLocaleString(isAr ? 'ar-EG' : 'en-US'), unit: 'EGP', icon: '💰', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'حجوزات نشطة' : 'Active', value: stats.activeBookingsCount || 0, icon: '📅', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'رحلات مكتملة' : 'Completed', value: stats.completedTripsCount || 0, icon: '✅', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'مركبات الأسطول' : 'Fleet', value: fleet.length, icon: '🚐', bg: 'bg-[#F1ECFF]' },
        ]}
      />
      <ProviderAreaChart titleAr="أداء الأعمال والإيرادات" titleEn="Business Performance" metricLabelAr="ج.م إجمالي الإيرادات" metricLabelEn="EGP Revenue" totalValue={stats.totalRevenueEgp || 0} />
      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">📊 {isAr ? 'ملخص مؤشرات الأسطول' : 'Fleet Summary'}</h2>
          <button type="button" onClick={exportExcel} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 py-2 text-xs font-black text-white shadow-xs cursor-pointer">⬇ {isAr ? 'تصدير ملف Excel' : 'Export Excel'}</button>
        </div>
        <table className="w-full text-xs">
          <tbody className="divide-y divide-[#F1F5F9]">
            <tr><td className="py-3 font-extrabold text-[#64748B]">{isAr ? 'المركبات الجاهزة للتشغيل' : 'Ready Vehicles'}</td><td className="py-3 font-black">{stats.availableVehiclesCount || 0}</td></tr>
            <tr><td className="py-3 font-extrabold text-[#64748B]">{isAr ? 'خطوط التوصيل النشطة' : 'Active Routes'}</td><td className="py-3 font-black">{routes.length}</td></tr>
            <tr><td className="py-3 font-extrabold text-[#64748B]">{isAr ? 'إجمالي الحجوزات' : 'Total Bookings'}</td><td className="py-3 font-black">{bookings.length}</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function TransportSettingsTab({ isAr, providerCtx, settings, onUpdated, notify }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    operationalStatus: settings?.operationalStatus || 'open',
    instantBooking: settings?.instantBooking ?? true,
    autoAssignDriver: settings?.autoAssignDriver ?? false,
    cancellationHours: settings?.cancellationHours ?? 12,
    airportWaitingMinutes: settings?.airportWaitingMinutes ?? 60,
    notifyEmail: settings?.notifyEmail ?? true,
    notifyNewBooking: settings?.notifyNewBooking ?? true,
  });

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await transportProviderApi.updateSettings({ ...providerCtx, ...form });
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
          { label: isAr ? 'حالة التشغيل' : 'Status', value: settings?.operationalStatus === 'closed' ? (isAr ? 'متوقف' : 'Closed') : (isAr ? 'نشط 24/7' : 'Active'), icon: '🟢', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'انتظار المطار المجاني' : 'Airport Wait', value: settings?.airportWaitingMinutes || 60, unit: isAr ? 'دقيقة' : 'min', icon: '✈️', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'مهلة الإلغاء' : 'Cancel Window', value: settings?.cancellationHours || 12, unit: isAr ? 'ساعة' : 'hrs', icon: '⏱️', bg: 'bg-[#FFF4E5]' },
        ]}
      />
      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">⚙️ {isAr ? 'جدول إعدادات شركة النقل' : 'Transport Settings'}</h2>
          <button type="button" onClick={() => setModalOpen(true)} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 py-2 text-xs font-black text-white shadow-xs cursor-pointer">⚙️ {isAr ? 'تعديل الإعدادات' : 'Edit Settings'}</button>
        </div>
        <table className="w-full text-xs">
          <tbody className="divide-y divide-[#F1F5F9]">
            <tr><td className="w-1/3 py-3 font-extrabold text-[#64748B]">{isAr ? 'الحجز الفوري' : 'Instant Booking'}</td><td className="py-3 font-black">{settings?.instantBooking !== false ? (isAr ? 'مفعّل' : 'On') : (isAr ? 'معطّل' : 'Off')}</td></tr>
            <tr><td className="py-3 font-extrabold text-[#64748B]">{isAr ? 'تعيين السائق تلقائياً' : 'Auto Assign Driver'}</td><td className="py-3 font-black">{settings?.autoAssignDriver ? (isAr ? 'مفعّل' : 'On') : (isAr ? 'يدوي' : 'Manual')}</td></tr>
            <tr><td className="py-3 font-extrabold text-[#64748B]">{isAr ? 'تنبيهات الحجز الجديد' : 'Booking Alerts'}</td><td className="py-3 font-black">{settings?.notifyNewBooking !== false ? (isAr ? 'مفعّلة' : 'On') : (isAr ? 'معطّلة' : 'Off')}</td></tr>
          </tbody>
        </table>
      </div>

      <DashboardModal open={modalOpen} onClose={() => setModalOpen(false)} title={isAr ? '⚙️ تعديل إعدادات التشغيل' : 'Edit Settings'}>
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="mb-1 block font-bold">{isAr ? 'انتظار المطار (دقيقة)' : 'Airport Wait (min)'}</label><input type="number" min={15} value={form.airportWaitingMinutes} onChange={(e) => setForm((p) => ({ ...p, airportWaitingMinutes: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'مهلة الإلغاء (ساعة)' : 'Cancel Window (hrs)'}</label><input type="number" min={0} value={form.cancellationHours} onChange={(e) => setForm((p) => ({ ...p, cancellationHours: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
          </div>
          {[
            { key: 'instantBooking', ar: 'تفعيل الحجز الفوري عبر ترافورا', en: 'Instant Booking' },
            { key: 'autoAssignDriver', ar: 'تعيين السائق المتاح تلقائياً', en: 'Auto Assign Driver' },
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
