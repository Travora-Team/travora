import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardModal, DashboardStatsStrip } from '../../../shared/components/DashboardModal';
import { ReelVideoUploader } from '../../../shared/components/ReelVideoUploader';
import { restaurantProviderApi } from '../api/restaurantApi';

const MEDIA_THEMES = [
  { id: 'nile-dinner', ar: 'عشاء النيل الفاخر', en: 'Nile Dinner' },
  { id: 'cairo', ar: 'إطلالة القاهرة', en: 'Cairo View' },
  { id: 'sharm', ar: 'البحر الأحمر وشرم', en: 'Red Sea' },
  { id: 'luxor', ar: 'الأقصر والضفة الشرقية', en: 'Luxor' },
  { id: 'khan-el-khalili', ar: 'القاهرة التراثية', en: 'Heritage Cairo' },
  { id: 'nile', ar: 'أجواء النيل والغروب', en: 'Nile Sunset' },
];

const CITIES = [
  { slug: 'cairo', ar: 'القاهرة' },
  { slug: 'giza', ar: 'الجيزة' },
  { slug: 'alexandria', ar: 'الإسكندرية' },
  { slug: 'sharm-el-sheikh', ar: 'شرم الشيخ' },
  { slug: 'hurghada', ar: 'الغردقة' },
  { slug: 'luxor', ar: 'الأقصر' },
  { slug: 'aswan', ar: 'أسوان' },
];

const EMPTY_MENU_FORM = {
  nameAr: '',
  categoryAr: 'الأطباق الرئيسية الفاخرة',
  priceEgp: 450,
  seatingZone: 'الصالة الرئيسية والتراس',
  prepMinutes: 20,
  descriptionAr: '',
};

export function RestaurantMenuTab({ isAr, providerCtx, menuItems, onUpdated, notify }) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(EMPTY_MENU_FORM);

  const filtered = menuItems.filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (item.nameAr || '').toLowerCase().includes(q) ||
      (item.categoryAr || '').toLowerCase().includes(q) ||
      (item.seatingZone || '').toLowerCase().includes(q)
    );
  });

  const availableCount = menuItems.filter((m) => m.available !== false).length;
  const avgPrice = menuItems.length
    ? Math.round(menuItems.reduce((s, m) => s + (Number(m.priceEgp) || 0), 0) / menuItems.length)
    : 0;

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_MENU_FORM);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm({
      nameAr: item.nameAr || '',
      categoryAr: item.categoryAr || 'الأطباق الرئيسية الفاخرة',
      priceEgp: item.priceEgp || 450,
      seatingZone: item.seatingZone || 'الصالة الرئيسية',
      prepMinutes: item.prepMinutes || 20,
      descriptionAr: item.descriptionAr || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nameAr.trim()) return;
    setSubmitting(true);
    try {
      if (editingId) {
        await restaurantProviderApi.updateMenuItem(editingId, { ...providerCtx, ...form });
        notify(isAr ? 'تم تحديث بيانات الطبق بنجاح.' : 'Menu item updated.');
      } else {
        await restaurantProviderApi.addMenuItem({ ...providerCtx, ...form });
        notify(isAr ? 'تمت إضافة الطبق / الباقة إلى قائمة المطعم.' : 'Dish added to menu.');
      }
      setModalOpen(false);
      await onUpdated();
    } catch (err) {
      notify(err.message || 'Error', true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleAvailable = async (item) => {
    try {
      await restaurantProviderApi.updateMenuItem(item.id, {
        ...providerCtx,
        available: item.available === false,
      });
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    }
  };

  const handleDelete = async (itemId) => {
    try {
      await restaurantProviderApi.deleteMenuItem(itemId, providerCtx);
      notify(isAr ? 'تم حذف الطبق من القائمة.' : 'Item removed.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    }
  };

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'إجمالي الأصناف' : 'Total Items', value: menuItems.length, icon: '🍽️', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'متاح حالياً' : 'Available', value: availableCount, icon: '✅', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'غير متاح' : 'Paused', value: menuItems.length - availableCount, icon: '⏸️', bg: 'bg-[#FFF4E5]' },
          {
            label: isAr ? 'متوسط السعر' : 'Avg. Price',
            value: avgPrice.toLocaleString(isAr ? 'ar-EG' : 'en-US'),
            unit: 'EGP',
            icon: '💰',
            bg: 'bg-[#F1ECFF]',
          },
        ]}
      />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-black text-[#0D2447]">
              🍽️ {isAr ? 'جدول قائمة الطعام والباقات' : 'Menu & Packages Table'}
            </h2>
            <p className="text-[11px] font-semibold text-[#64748B]">
              {isAr ? `عرض ${filtered.length} من ${menuItems.length} صنف` : `Showing ${filtered.length} of ${menuItems.length} items`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'بحث في القائمة...' : 'Search menu...'}
              className="h-9 w-48 rounded-full border border-[#DCEBFA] bg-[#F8FBFF] px-3.5 text-xs outline-none focus:border-[#0099FF] focus:bg-white"
            />
            <button
              type="button"
              onClick={openAdd}
              className="flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 text-xs font-black text-white shadow-xs hover:opacity-95 cursor-pointer"
            >
              <span>+</span>
              <span>{isAr ? 'إضافة طبق / باقة' : 'Add Dish'}</span>
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">
            {isAr ? 'لا توجد أصناف في القائمة حالياً. اضغط على «+ إضافة طبق / باقة» للبدء.' : 'No menu items yet.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                  <th className="py-2.5 text-start">{isAr ? 'اسم الطبق / الباقة' : 'Item'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'التصنيف' : 'Category'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'منطقة التقديم' : 'Zone'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'التحضير' : 'Prep'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'السعر' : 'Price'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                  <th className="py-2.5 text-end">{isAr ? 'إجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F8FBFF]/80">
                    <td className="py-3">
                      <div className="font-black text-[#0D2447]">{item.nameAr}</div>
                      {item.descriptionAr && (
                        <div className="mt-0.5 max-w-xs truncate text-[10.5px] text-[#64748B]">{item.descriptionAr}</div>
                      )}
                    </td>
                    <td className="py-3 text-[#475569] font-semibold">{item.categoryAr}</td>
                    <td className="py-3 text-[#64748B]">{item.seatingZone}</td>
                    <td className="py-3 text-[#64748B]">{item.prepMinutes || 20} {isAr ? 'د' : 'm'}</td>
                    <td className="py-3 font-black text-[#00806B]">
                      {Number(item.priceEgp).toLocaleString(isAr ? 'ar-EG' : 'en-US')} {isAr ? 'ج.م' : 'EGP'}
                    </td>
                    <td className="py-3">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${
                          item.available !== false
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {item.available !== false ? (isAr ? 'متاح' : 'Available') : (isAr ? 'متوقف' : 'Paused')}
                      </span>
                    </td>
                    <td className="py-3 text-end">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleAvailable(item)}
                          className="rounded-lg border border-[#DCEBFA] bg-white px-2 py-1 text-[10px] font-extrabold text-[#0077CC] hover:bg-[#EEF8FF] cursor-pointer"
                        >
                          {item.available !== false ? (isAr ? 'إيقاف' : 'Pause') : (isAr ? 'تفعيل' : 'Enable')}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="rounded-lg border border-[#DCEBFA] bg-white px-2 py-1 text-[10px] font-extrabold text-[#0D2447] hover:bg-[#EEF8FF] cursor-pointer"
                        >
                          ✏️ {isAr ? 'تعديل' : 'Edit'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-extrabold text-rose-600 hover:bg-rose-100 cursor-pointer"
                        >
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
        title={editingId ? (isAr ? '✏️ تعديل طبق / باقة' : 'Edit Menu Item') : (isAr ? '+ إضافة طبق أو باقة جديدة' : 'Add Dish / Package')}
        subtitle={isAr ? 'تُعرض الأطباق والباقات مباشرة للمسافرين في صفحة مطعمك' : 'Published directly to your restaurant menu'}
      >
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-bold">{isAr ? 'اسم الطبق / الباقة *' : 'Item Name *'}</label>
            <input
              type="text"
              required
              value={form.nameAr}
              onChange={(e) => setForm((p) => ({ ...p, nameAr: e.target.value }))}
              placeholder={isAr ? 'مثال: عشاء بحري فاخر لشخصين' : 'e.g. Royal Seafood Tasting'}
              className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none focus:border-[#0099FF] focus:bg-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'التصنيف' : 'Category'}</label>
              <select
                value={form.categoryAr}
                onChange={(e) => setForm((p) => ({ ...p, categoryAr: e.target.value }))}
                className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none"
              >
                <option value="الأطباق الرئيسية الفاخرة">الأطباق الرئيسية الفاخرة</option>
                <option value="المقبلات والسلطات">المقبلات والسلطات</option>
                <option value="قائمة عشاء تذوق Fine Dining">Fine Dining</option>
                <option value="الحلويات والمشروبات">الحلويات والمشروبات</option>
                <option value="باقات المناسبات الخاصة">باقات المناسبات</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'السعر (ج.م)' : 'Price (EGP)'}</label>
              <input
                type="number"
                min={10}
                value={form.priceEgp}
                onChange={(e) => setForm((p) => ({ ...p, priceEgp: Number(e.target.value) }))}
                className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'منطقة التقديم' : 'Seating Zone'}</label>
              <input
                type="text"
                value={form.seatingZone}
                onChange={(e) => setForm((p) => ({ ...p, seatingZone: e.target.value }))}
                className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'وقت التحضير (دقيقة)' : 'Prep (min)'}</label>
              <input
                type="number"
                min={5}
                value={form.prepMinutes}
                onChange={(e) => setForm((p) => ({ ...p, prepMinutes: Number(e.target.value) }))}
                className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block font-bold">{isAr ? 'وصف ومكونات الطبق' : 'Description'}</label>
            <textarea
              rows={3}
              value={form.descriptionAr}
              onChange={(e) => setForm((p) => ({ ...p, descriptionAr: e.target.value }))}
              placeholder={isAr ? 'مكونات الطبق، الحساسية، أو ما تشمله الباقة...' : 'Ingredients or package details...'}
              className="w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] p-3 outline-none focus:border-[#0099FF] focus:bg-white"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white shadow-xs cursor-pointer disabled:opacity-60"
            >
              {submitting ? '...' : editingId ? (isAr ? 'حفظ التعديلات' : 'Save') : (isAr ? '+ نشر في القائمة' : '+ Publish')}
            </button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}

export function RestaurantReservationsTab({ isAr, providerCtx, reservations, onUpdated, notify }) {
  const [filter, setFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    guestName: '',
    guestPhone: '',
    guestsCount: 2,
    reservationDate: new Date().toISOString().slice(0, 10),
    reservationTime: '20:30 مساءً',
    zone: 'تراس النيل VIP',
    packageTitle: 'حجز طاولة عشاء',
    amountEgp: 1200,
    notes: '',
  });

  const filtered = filter === 'all' ? reservations : reservations.filter((r) => r.status === filter);
  const confirmedCount = reservations.filter((r) => r.status === 'confirmed' || r.status === 'completed').length;
  const pendingCount = reservations.filter((r) => r.status === 'pending').length;
  const totalRev = reservations
    .filter((r) => r.status !== 'cancelled')
    .reduce((s, r) => s + (Number(r.amountEgp) || 0), 0);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.guestName.trim()) return;
    setSubmitting(true);
    try {
      await restaurantProviderApi.addReservation({ ...providerCtx, ...form });
      setModalOpen(false);
      setForm({
        guestName: '',
        guestPhone: '',
        guestsCount: 2,
        reservationDate: new Date().toISOString().slice(0, 10),
        reservationTime: '20:30 مساءً',
        zone: 'تراس النيل VIP',
        packageTitle: 'حجز طاولة عشاء',
        amountEgp: 1200,
        notes: '',
      });
      notify(isAr ? 'تم تسجيل حجز الطاولة الجديد بنجاح.' : 'Reservation added.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatus = async (resId, status) => {
    try {
      await restaurantProviderApi.updateReservationStatus(resId, { ...providerCtx, status });
      notify(isAr ? 'تم تحديث حالة الحجز.' : 'Reservation status updated.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    }
  };

  const statusBadge = (status) => {
    if (status === 'completed') return { cls: 'bg-sky-50 text-sky-700 border-sky-200', ar: 'مكتمل', en: 'Completed' };
    if (status === 'cancelled') return { cls: 'bg-rose-50 text-rose-700 border-rose-200', ar: 'ملغي', en: 'Cancelled' };
    if (status === 'pending') return { cls: 'bg-amber-50 text-amber-700 border-amber-200', ar: 'قيد الانتظار', en: 'Pending' };
    return { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', ar: 'مؤكد', en: 'Confirmed' };
  };

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'إجمالي الحجوزات' : 'Total Bookings', value: reservations.length, icon: '📅', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'المؤكدة والمكتملة' : 'Confirmed', value: confirmedCount, icon: '✅', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'قيد الانتظار' : 'Pending', value: pendingCount, icon: '⏳', bg: 'bg-[#FFF4E5]' },
          {
            label: isAr ? 'قيمة الحجوزات' : 'Total Revenue',
            value: totalRev.toLocaleString(isAr ? 'ar-EG' : 'en-US'),
            unit: 'EGP',
            icon: '💰',
            bg: 'bg-[#F1ECFF]',
          },
        ]}
      />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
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
                className={`rounded-full px-3 py-1.5 text-[11px] font-extrabold cursor-pointer ${
                  filter === f.id
                    ? 'bg-[#0099FF] text-white'
                    : 'bg-[#EEF5FC] text-[#475569] hover:text-[#0099FF]'
                }`}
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
            <span>{isAr ? 'إضافة حجز جديد' : 'New Reservation'}</span>
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">
            {isAr ? 'لا توجد حجوزات مطابقة لهذا الفلتر حالياً.' : 'No reservations found.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                  <th className="py-2.5 text-start">#</th>
                  <th className="py-2.5 text-start">{isAr ? 'العميل' : 'Guest'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الأشخاص' : 'Guests'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الموعد' : 'Date & Time'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'المنطقة' : 'Zone'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'القيمة' : 'Amount'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                  <th className="py-2.5 text-end">{isAr ? 'إجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filtered.map((r) => {
                  const b = statusBadge(r.status);
                  return (
                    <tr key={r.id} className="hover:bg-[#F8FBFF]/80">
                      <td className="py-3 font-mono font-black text-[#0099FF]">{r.reference}</td>
                      <td className="py-3">
                        <div className="font-black text-[#0D2447]">{r.guestName}</div>
                        {r.guestPhone && <div className="text-[10.5px] text-[#64748B]">{r.guestPhone}</div>}
                      </td>
                      <td className="py-3 font-bold">{r.guestsCount}</td>
                      <td className="py-3 text-[#475569]">{r.reservationDate} • {r.reservationTime}</td>
                      <td className="py-3 text-[#64748B]">{r.zone}</td>
                      <td className="py-3 font-black text-[#00806B]">
                        {Number(r.amountEgp || 0).toLocaleString(isAr ? 'ar-EG' : 'en-US')} {isAr ? 'ج.م' : 'EGP'}
                      </td>
                      <td className="py-3">
                        <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${b.cls}`}>
                          {isAr ? b.ar : b.en}
                        </span>
                      </td>
                      <td className="py-3 text-end">
                        <div className="inline-flex items-center gap-1">
                          {r.status !== 'confirmed' && (
                            <button
                              type="button"
                              onClick={() => handleStatus(r.id, 'confirmed')}
                              className="rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-1 text-[10px] font-extrabold text-emerald-700 cursor-pointer"
                            >
                              {isAr ? 'تأكيد' : 'Confirm'}
                            </button>
                          )}
                          {r.status !== 'completed' && (
                            <button
                              type="button"
                              onClick={() => handleStatus(r.id, 'completed')}
                              className="rounded-lg bg-sky-50 border border-sky-200 px-2 py-1 text-[10px] font-extrabold text-sky-700 cursor-pointer"
                            >
                              {isAr ? 'إتمام' : 'Done'}
                            </button>
                          )}
                          {r.status !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={() => handleStatus(r.id, 'cancelled')}
                              className="rounded-lg bg-rose-50 border border-rose-200 px-2 py-1 text-[10px] font-extrabold text-rose-600 cursor-pointer"
                            >
                              {isAr ? 'إلغاء' : 'Cancel'}
                            </button>
                          )}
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

      <DashboardModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={isAr ? '+ تسجيل حجز طاولة جديد' : '+ Add New Reservation'}
        subtitle={isAr ? 'للحجوزات الهاتفية أو الضيوف المباشرين داخل المطعم' : 'For phone or walk-in reservations'}
      >
        <form onSubmit={handleAdd} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-bold">{isAr ? 'اسم العميل *' : 'Guest Name *'}</label>
            <input
              type="text"
              required
              value={form.guestName}
              onChange={(e) => setForm((p) => ({ ...p, guestName: e.target.value }))}
              className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'رقم الهاتف' : 'Phone'}</label>
              <input
                type="text"
                value={form.guestPhone}
                onChange={(e) => setForm((p) => ({ ...p, guestPhone: e.target.value }))}
                className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'عدد الأشخاص' : 'Guests'}</label>
              <input
                type="number"
                min={1}
                value={form.guestsCount}
                onChange={(e) => setForm((p) => ({ ...p, guestsCount: Number(e.target.value) }))}
                className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'التاريخ' : 'Date'}</label>
              <input
                type="date"
                value={form.reservationDate}
                onChange={(e) => setForm((p) => ({ ...p, reservationDate: e.target.value }))}
                className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'الوقت' : 'Time'}</label>
              <input
                type="text"
                value={form.reservationTime}
                onChange={(e) => setForm((p) => ({ ...p, reservationTime: e.target.value }))}
                className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'منطقة الجلوس' : 'Zone'}</label>
              <input
                type="text"
                value={form.zone}
                onChange={(e) => setForm((p) => ({ ...p, zone: e.target.value }))}
                className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'القيمة المتوقعة (ج.م)' : 'Amount (EGP)'}</label>
              <input
                type="number"
                min={0}
                value={form.amountEgp}
                onChange={(e) => setForm((p) => ({ ...p, amountEgp: Number(e.target.value) }))}
                className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer disabled:opacity-60"
            >
              {submitting ? '...' : isAr ? '+ تأكيد وتسجيل الحجز' : '+ Record Booking'}
            </button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}

export function RestaurantReelsTab({ isAr, providerCtx, providerName, reels, onUpdated, notify }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const makeDefaultForm = () => ({
    titleAr: '',
    placeNameAr: providerName || '',
    citySlug: 'cairo',
    cityNameAr: 'القاهرة',
    categoryAr: 'فخامة وضيافة',
    shortInfoAr: '',
    captionAr: '',
    tagsAr: 'مطاعم • عشاء فاخر • ضيافة • النيل',
    mediaKey: 'nile-dinner',
    videoUrl: '',
    assetId: null,
    durationSeconds: 20,
    estimatedBudgetEgp: 1200,
    bestTimeAr: '08:00 مساءً — أجواء العشاء',
  });
  const [form, setForm] = useState(makeDefaultForm);

  const liveCount = reels.filter((r) => r.status !== 'hidden').length;
  const totalViews = reels.reduce((s, r) => s + (Number(r.views_count) || 0), 0);
  const totalLikes = reels.reduce((s, r) => s + (Number(r.likes_count) || 0), 0);

  const openAdd = () => {
    setEditingId(null);
    setForm(makeDefaultForm());
    setModalOpen(true);
  };

  const openEdit = (reel) => {
    setEditingId(reel.id);
    setForm({
      titleAr: reel.title_ar || '',
      placeNameAr: reel.place_name_ar || providerName || '',
      citySlug: reel.city_slug || 'cairo',
      cityNameAr: reel.city_name_ar || 'القاهرة',
      categoryAr: reel.category_ar || 'فخامة وضيافة',
      shortInfoAr: reel.short_info_ar || '',
      captionAr: reel.caption_ar || '',
      tagsAr: reel.tags_ar || '',
      mediaKey: reel.media_key || 'nile-dinner',
      videoUrl: reel.video_url || '',
      assetId: reel.asset_id || null,
      durationSeconds: reel.duration_seconds || 20,
      estimatedBudgetEgp: reel.estimated_budget_egp || 1200,
      bestTimeAr: reel.best_time_ar || '08:00 مساءً',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.titleAr.trim()) return;
    setSubmitting(true);
    try {
      if (editingId) {
        await restaurantProviderApi.updateReel(editingId, form);
        notify(isAr ? 'تم تحديث بيانات الريل بنجاح.' : 'Reel updated.');
      } else {
        await restaurantProviderApi.createReel({ ...providerCtx, ...form });
        notify(isAr ? 'تم نشر الريل بنجاح! يظهر الآن للمسافرين في صفحة الريلز.' : 'Reel published!');
      }
      setModalOpen(false);
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (reel) => {
    try {
      await restaurantProviderApi.updateReel(reel.id, {
        status: reel.status === 'hidden' ? 'published' : 'hidden',
      });
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    }
  };

  const handleDelete = async (reelId) => {
    try {
      await restaurantProviderApi.deleteReel(reelId);
      notify(isAr ? 'تم حذف الريل نهائياً.' : 'Reel deleted.');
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
          { label: isAr ? 'منشور حالياً' : 'Published', value: liveCount, icon: '🟢', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'إجمالي المشاهدات' : 'Total Views', value: totalViews, icon: '👁️', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'إجمالي الإعجابات' : 'Total Likes', value: totalLikes, icon: '❤️', bg: 'bg-[#F1ECFF]' },
        ]}
      />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-black text-[#0D2447]">
              🎥 {isAr ? 'جدول الريلز الترويجية' : 'Promotional Reels Table'}
            </h2>
            <p className="text-[11px] font-semibold text-[#64748B]">
              {isAr ? 'فيديوهات مطعمك المعروضة للمسافرين بجودة تلقائية عالية' : 'Your promotional videos shown to travelers'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/reels"
              className="rounded-full border border-[#DCEBFA] bg-[#F8FBFF] px-3.5 py-2 text-xs font-extrabold text-[#0077CC] hover:bg-[#EEF8FF]"
            >
              {isAr ? 'معاينة الريلز ←' : 'View Feed →'}
            </Link>
            <button
              type="button"
              onClick={openAdd}
              className="flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 text-xs font-black text-white shadow-xs cursor-pointer"
            >
              <span>+</span>
              <span>{isAr ? 'رفع ونشر ريل جديد' : 'Upload New Reel'}</span>
            </button>
          </div>
        </div>

        {reels.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">
            {isAr ? 'لم تنشر أي ريلز بعد. اضغط «+ رفع ونشر ريل جديد» لإطلاق أول فيديو ترويجي!' : 'No reels published yet.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                  <th className="py-2.5 text-start">{isAr ? 'عنوان الريل' : 'Reel Title'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'المدينة' : 'City'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'البث والجودة' : 'Streaming'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'المشاهدات' : 'Views'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الإعجابات' : 'Likes'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                  <th className="py-2.5 text-end">{isAr ? 'إجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {reels.map((rl) => (
                  <tr key={rl.id} className="hover:bg-[#F8FBFF]/80">
                    <td className="py-3">
                      <div className="font-black text-[#0D2447]">{rl.title_ar}</div>
                      <div className="mt-0.5 max-w-xs truncate text-[10.5px] text-[#64748B]">{rl.short_info_ar}</div>
                    </td>
                    <td className="py-3 text-[#475569] font-semibold">{rl.city_name_ar}</td>
                    <td className="py-3">
                      <span className="rounded-full bg-[#EEF8FF] border border-[#BCE3FF] px-2 py-0.5 text-[10px] font-extrabold text-[#0077CC]">
                        {rl.hls_url ? (isAr ? 'فيديو عالي الجودة' : 'HD Video') : rl.video_url ? (isAr ? 'فيديو' : 'Video') : isAr ? 'صورة' : 'Cover'}
                      </span>
                    </td>
                    <td className="py-3 font-bold">👁 {rl.views_count || 0}</td>
                    <td className="py-3 font-bold">❤️ {rl.likes_count || 0}</td>
                    <td className="py-3">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${
                          rl.status !== 'hidden'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {rl.status !== 'hidden' ? (isAr ? 'منشور' : 'Live') : (isAr ? 'مخفي' : 'Hidden')}
                      </span>
                    </td>
                    <td className="py-3 text-end">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleStatus(rl)}
                          className="rounded-lg border border-[#DCEBFA] bg-white px-2 py-1 text-[10px] font-extrabold text-[#0077CC] cursor-pointer"
                        >
                          {rl.status !== 'hidden' ? (isAr ? 'إخفاء' : 'Hide') : (isAr ? 'نشر' : 'Publish')}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(rl)}
                          className="rounded-lg border border-[#DCEBFA] bg-white px-2 py-1 text-[10px] font-extrabold cursor-pointer"
                        >
                          ✏️ {isAr ? 'تعديل' : 'Edit'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(rl.id)}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-extrabold text-rose-600 cursor-pointer"
                        >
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
        maxWidth="max-w-xl"
        title={editingId ? (isAr ? '✏️ تعديل الريل' : 'Edit Reel') : (isAr ? '🎬 رفع ونشر ريل جديد' : 'Upload & Publish Reel')}
        subtitle={isAr ? 'ارفع فيديو قصير لمطعمك ليظهر للمسافرين ويزيد الحجوزات' : 'Upload a short video to attract travelers'}
      >
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          {!editingId && (
            <ReelVideoUploader
              isAr={isAr}
              providerId={providerCtx?.providerId}
              onAssetReady={(asset) => {
                setForm((p) => ({
                  ...p,
                  assetId: asset.id,
                  videoUrl: asset.stream_fallback_url || p.videoUrl,
                  durationSeconds: asset.duration_seconds || p.durationSeconds,
                }));
              }}
            />
          )}

          <div>
            <label className="mb-1 block font-bold">{isAr ? 'عنوان الريل *' : 'Reel Title *'}</label>
            <input
              type="text"
              required
              value={form.titleAr}
              onChange={(e) => setForm((p) => ({ ...p, titleAr: e.target.value }))}
              placeholder={isAr ? 'مثال: كواليس تحضير عشاء الغروب على النيل' : 'e.g. Sunset Nile Dining'}
              className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'المدينة' : 'City'}</label>
              <select
                value={form.citySlug}
                onChange={(e) => {
                  const c = CITIES.find((x) => x.slug === e.target.value);
                  setForm((p) => ({ ...p, citySlug: e.target.value, cityNameAr: c?.ar || 'القاهرة' }));
                }}
                className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none"
              >
                {CITIES.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.ar}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'صورة الغلاف البديلة' : 'Fallback Cover'}</label>
              <select
                value={form.mediaKey}
                onChange={(e) => setForm((p) => ({ ...p, mediaKey: e.target.value }))}
                className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none"
              >
                {MEDIA_THEMES.map((m) => (
                  <option key={m.id} value={m.id}>{isAr ? m.ar : m.en}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-bold">{isAr ? 'وصف مختصر يظهر على الريل *' : 'Short Highlight *'}</label>
            <input
              type="text"
              required
              value={form.shortInfoAr}
              onChange={(e) => setForm((p) => ({ ...p, shortInfoAr: e.target.value }))}
              className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'متوسط الفاتورة (ج.م)' : 'Est. Budget'}</label>
              <input
                type="number"
                min={50}
                value={form.estimatedBudgetEgp}
                onChange={(e) => setForm((p) => ({ ...p, estimatedBudgetEgp: Number(e.target.value) }))}
                className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'أفضل وقت للزيارة' : 'Best Time'}</label>
              <input
                type="text"
                value={form.bestTimeAr}
                onChange={(e) => setForm((p) => ({ ...p, bestTimeAr: e.target.value }))}
                className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-bold">{isAr ? 'الكلمات المفتاحية للبحث' : 'Discovery Tags'}</label>
            <input
              type="text"
              value={form.tagsAr}
              onChange={(e) => setForm((p) => ({ ...p, tagsAr: e.target.value }))}
              className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer disabled:opacity-60"
            >
              {submitting ? '...' : editingId ? (isAr ? 'حفظ التعديلات' : 'Save') : (isAr ? '🎬 نشر الريل الآن' : 'Publish Reel')}
            </button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}
