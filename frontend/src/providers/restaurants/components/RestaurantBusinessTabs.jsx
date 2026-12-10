import { useState } from 'react';
import { DashboardModal, DashboardStatsStrip } from '../../../shared/components/DashboardModal';
import { ProviderAreaChart } from '../../../shared/components/ProviderDashboardShell';
import { restaurantProviderApi } from '../api/restaurantApi';

export function RestaurantReviewsTab({ isAr, providerCtx, reservations, reviews, stats, onUpdated, notify }) {
  const [view, setView] = useState('reviews'); // reviews | customers
  const [replyModalReview, setReplyModalReview] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  const customerMap = new Map();
  reservations.forEach((r) => {
    const key = r.guestName || r.reference;
    const prev = customerMap.get(key) || {
      name: r.guestName,
      phone: r.guestPhone || '—',
      visits: 0,
      totalSpent: 0,
      lastTime: r.reservationDate || r.reservationTime,
    };
    prev.visits += 1;
    prev.totalSpent += Number(r.amountEgp) || 0;
    customerMap.set(key, prev);
  });
  const customers = Array.from(customerMap.values());
  const repliedCount = reviews.filter((r) => r.replyText).length;

  const handleReplySubmit = async (e) => {
    e.preventDefault();
    if (!replyModalReview || !replyText.trim()) return;
    setSending(true);
    try {
      await restaurantProviderApi.replyToReview(replyModalReview.id, { ...providerCtx, replyText });
      setReplyModalReview(null);
      setReplyText('');
      notify(isAr ? 'تم إرسال الرد على تقييم العميل.' : 'Reply posted.');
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
          { label: isAr ? 'تم الرد عليها' : 'Replied', value: repliedCount, icon: '✅', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'العملاء المسجلون' : 'Customers', value: customers.length, icon: '👥', bg: 'bg-[#F1ECFF]' },
        ]}
      />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">
            {view === 'reviews'
              ? isAr ? '⭐ جدول تقييمات الضيوف' : 'Guest Reviews Table'
              : isAr ? '👥 جدول العملاء المسجلين' : 'Customers Directory Table'}
          </h2>
          <div className="flex items-center gap-1.5 rounded-full bg-[#EEF5FC] p-1">
            <button
              type="button"
              onClick={() => setView('reviews')}
              className={`rounded-full px-3.5 py-1 text-xs font-extrabold cursor-pointer ${
                view === 'reviews' ? 'bg-[#0099FF] text-white' : 'text-[#475569]'
              }`}
            >
              {isAr ? `التقييمات (${reviews.length})` : `Reviews (${reviews.length})`}
            </button>
            <button
              type="button"
              onClick={() => setView('customers')}
              className={`rounded-full px-3.5 py-1 text-xs font-extrabold cursor-pointer ${
                view === 'customers' ? 'bg-[#0099FF] text-white' : 'text-[#475569]'
              }`}
            >
              {isAr ? `العملاء (${customers.length})` : `Customers (${customers.length})`}
            </button>
          </div>
        </div>

        {view === 'reviews' ? (
          reviews.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">
              {isAr ? 'لا توجد تقييمات حتى الآن. ستظهر هنا فور تقييم الضيوف.' : 'No guest reviews yet.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                    <th className="py-2.5 text-start">{isAr ? 'العميل' : 'Guest'}</th>
                    <th className="py-2.5 text-start">{isAr ? 'التقييم' : 'Rating'}</th>
                    <th className="py-2.5 text-start">{isAr ? 'التعليق' : 'Comment'}</th>
                    <th className="py-2.5 text-start">{isAr ? 'رد المطعم' : 'Reply'}</th>
                    <th className="py-2.5 text-end">{isAr ? 'إجراء' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {reviews.map((rv) => (
                    <tr key={rv.id} className="hover:bg-[#F8FBFF]/80">
                      <td className="py-3 font-black text-[#0D2447]">{rv.guestName}</td>
                      <td className="py-3 font-black text-amber-500">{'★'.repeat(rv.rating || 5)}</td>
                      <td className="py-3 text-[#475569] max-w-sm">{rv.comment}</td>
                      <td className="py-3 text-[#0077CC] font-semibold max-w-xs">{rv.replyText || '—'}</td>
                      <td className="py-3 text-end">
                        <button
                          type="button"
                          onClick={() => {
                            setReplyModalReview(rv);
                            setReplyText(rv.replyText || '');
                          }}
                          className="rounded-lg border border-[#DCEBFA] bg-white px-2.5 py-1 text-[10px] font-extrabold text-[#0077CC] hover:bg-[#EEF8FF] cursor-pointer"
                        >
                          💬 {rv.replyText ? (isAr ? 'تعديل الرد' : 'Edit Reply') : (isAr ? 'رد' : 'Reply')}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : customers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">
            {isAr ? 'سيظهر هنا سجل عملائك تلقائياً مع أول حجز.' : 'No customers recorded yet.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                  <th className="py-2.5 text-start">{isAr ? 'اسم العميل' : 'Customer'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الهاتف' : 'Phone'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'عدد الزيارات' : 'Visits'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'آخر موعد' : 'Last Visit'}</th>
                  <th className="py-2.5 text-end">{isAr ? 'إجمالي الإنفاق' : 'Total Spent'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {customers.map((c, idx) => (
                  <tr key={idx} className="hover:bg-[#F8FBFF]/80">
                    <td className="py-3 font-black text-[#0D2447]">{c.name}</td>
                    <td className="py-3 text-[#64748B]">{c.phone}</td>
                    <td className="py-3 font-bold">{c.visits}</td>
                    <td className="py-3 text-[#64748B]">{c.lastTime || '—'}</td>
                    <td className="py-3 text-end font-black text-[#00806B]">
                      {c.totalSpent.toLocaleString(isAr ? 'ar-EG' : 'en-US')} {isAr ? 'ج.م' : 'EGP'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DashboardModal
        open={Boolean(replyModalReview)}
        onClose={() => setReplyModalReview(null)}
        title={isAr ? '💬 الرد على تقييم العميل' : 'Reply to Guest Review'}
        subtitle={replyModalReview?.guestName}
      >
        <form onSubmit={handleReplySubmit} className="space-y-3 text-xs">
          <div className="rounded-xl bg-[#F8FBFF] border border-[#E3EEF8] p-3 text-[#475569]">
            {replyModalReview?.comment}
          </div>
          <textarea
            rows={4}
            required
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder={isAr ? 'اكتب رد المطعم الرسمي...' : 'Write your official response...'}
            className="w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] p-3 outline-none focus:border-[#0099FF] focus:bg-white"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReplyModalReview(null)}
              className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={sending}
              className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer"
            >
              {sending ? '...' : isAr ? 'إرسال الرد' : 'Post Reply'}
            </button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}

export function RestaurantOffersTab({ isAr, providerCtx, offers, onUpdated, notify }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    titleAr: '',
    code: '',
    discountType: 'percent',
    discountValue: 15,
    minSpendEgp: 500,
    validUntil: '',
    descriptionAr: '',
  });

  const activeCount = offers.filter((o) => o.active).length;

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.titleAr.trim()) return;
    setSubmitting(true);
    try {
      await restaurantProviderApi.addOffer({ ...providerCtx, ...form });
      setModalOpen(false);
      setForm({ titleAr: '', code: '', discountType: 'percent', discountValue: 15, minSpendEgp: 500, validUntil: '', descriptionAr: '' });
      notify(isAr ? 'تم إطلاق العرض الترويجي بنجاح!' : 'Promotional offer created!');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (offer) => {
    try {
      await restaurantProviderApi.updateOffer(offer.id, { ...providerCtx, active: !offer.active });
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    }
  };

  const removeOffer = async (offerId) => {
    try {
      await restaurantProviderApi.deleteOffer(offerId, providerCtx);
      notify(isAr ? 'تم حذف العرض.' : 'Offer deleted.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    }
  };

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'إجمالي العروض' : 'Total Offers', value: offers.length, icon: '🏷️', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'عروض نشطة' : 'Active Offers', value: activeCount, icon: '✅', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'عروض متوقفة' : 'Paused', value: offers.length - activeCount, icon: '⏸️', bg: 'bg-[#FFF4E5]' },
        ]}
      />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">
            🎁 {isAr ? 'جدول العروض وأكواد الخصم' : 'Offers & Promo Codes Table'}
          </h2>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 text-xs font-black text-white shadow-xs cursor-pointer"
          >
            <span>+</span>
            <span>{isAr ? 'إضافة عرض / كود خصم' : 'New Offer'}</span>
          </button>
        </div>

        {offers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">
            {isAr ? 'لا توجد عروض حالياً. اضغط على «+ إضافة عرض / كود خصم» للبدء.' : 'No offers yet.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                  <th className="py-2.5 text-start">{isAr ? 'عنوان العرض' : 'Offer'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الكود' : 'Code'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الخصم' : 'Discount'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الحد الأدنى' : 'Min Spend'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'تاريخ الانتهاء' : 'Valid Until'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                  <th className="py-2.5 text-end">{isAr ? 'إجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {offers.map((o) => (
                  <tr key={o.id} className="hover:bg-[#F8FBFF]/80">
                    <td className="py-3 font-black text-[#0D2447]">{o.titleAr}</td>
                    <td className="py-3">
                      <span className="rounded-lg bg-[#0D2447] px-2 py-0.5 font-mono text-[10.5px] font-black text-white">
                        {o.code}
                      </span>
                    </td>
                    <td className="py-3 font-black text-[#00806B]">
                      {o.discountType === 'percent' ? `${o.discountValue}%` : `${o.discountValue} ج.م`}
                    </td>
                    <td className="py-3 text-[#64748B]">{o.minSpendEgp} ج.م</td>
                    <td className="py-3 text-[#64748B]">{o.validUntil || '—'}</td>
                    <td className="py-3">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${
                          o.active
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'bg-slate-100 border-slate-200 text-slate-600'
                        }`}
                      >
                        {o.active ? (isAr ? 'نشط' : 'Active') : (isAr ? 'متوقف' : 'Paused')}
                      </span>
                    </td>
                    <td className="py-3 text-end">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleActive(o)}
                          className="rounded-lg border border-[#DCEBFA] bg-white px-2.5 py-1 text-[10px] font-extrabold text-[#0077CC] cursor-pointer"
                        >
                          {o.active ? (isAr ? 'إيقاف' : 'Pause') : (isAr ? 'تفعيل' : 'Activate')}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeOffer(o.id)}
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
        title={isAr ? '🏷️ إنشاء عرض أو كود خصم جديد' : 'Create Promotional Offer'}
      >
        <form onSubmit={handleAdd} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-bold">{isAr ? 'عنوان العرض *' : 'Offer Title *'}</label>
            <input
              type="text"
              required
              value={form.titleAr}
              onChange={(e) => setForm((p) => ({ ...p, titleAr: e.target.value }))}
              placeholder={isAr ? 'مثال: خصم 20% على عشاء عطلة نهاية الأسبوع' : 'e.g. 20% Weekend Dinner'}
              className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'كود الخصم' : 'Promo Code'}</label>
              <input
                type="text"
                value={form.code}
                onChange={(e) => setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                placeholder="NILE20"
                className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 font-mono uppercase outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'نوع الخصم' : 'Type'}</label>
              <select
                value={form.discountType}
                onChange={(e) => setForm((p) => ({ ...p, discountType: e.target.value }))}
                className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none"
              >
                <option value="percent">{isAr ? 'نسبة مئوية (%)' : 'Percentage (%)'}</option>
                <option value="fixed">{isAr ? 'مبلغ ثابت (ج.م)' : 'Fixed (EGP)'}</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'قيمة الخصم' : 'Value'}</label>
              <input
                type="number"
                min={1}
                value={form.discountValue}
                onChange={(e) => setForm((p) => ({ ...p, discountValue: Number(e.target.value) }))}
                className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'الحد الأدنى (ج.م)' : 'Min Spend'}</label>
              <input
                type="number"
                min={0}
                value={form.minSpendEgp}
                onChange={(e) => setForm((p) => ({ ...p, minSpendEgp: Number(e.target.value) }))}
                className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block font-bold">{isAr ? 'تاريخ الانتهاء' : 'Valid Until'}</label>
            <input
              type="date"
              value={form.validUntil}
              onChange={(e) => setForm((p) => ({ ...p, validUntil: e.target.value }))}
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
              className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer"
            >
              {submitting ? '...' : isAr ? '+ إطلاق العرض' : '+ Launch Offer'}
            </button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}

export function RestaurantReportsTab({ isAr, stats, reservations, menuItems, reels }) {
  const avgCheck = reservations.length
    ? Math.round((stats.totalRevenueEgp || 0) / reservations.length)
    : stats.avgMealPriceEgp || 0;

  const exportCsv = () => {
    const headers = ['Reference', 'Guest', 'GuestsCount', 'Date', 'Time', 'Zone', 'AmountEGP', 'Status'];
    const rows = reservations.map((r) => [
      r.reference,
      r.guestName,
      r.guestsCount,
      r.reservationDate || '',
      r.reservationTime || '',
      r.zone || '',
      r.amountEgp || 0,
      r.status || 'confirmed',
    ]);
    const csv = '\uFEFF' + [headers, ...rows].map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `travora-restaurant-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'متوسط الفاتورة' : 'Avg. Check', value: avgCheck.toLocaleString(isAr ? 'ar-EG' : 'en-US'), unit: 'EGP', icon: '💳', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'إجمالي الضيوف' : 'Total Guests', value: stats.totalGuests || 0, icon: '👥', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'مشاهدات الريلز' : 'Reel Views', value: stats.totalReelViews || 0, icon: '👁️', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'إعجابات الريلز' : 'Reel Likes', value: stats.totalReelLikes || 0, icon: '❤️', bg: 'bg-[#F1ECFF]' },
        ]}
      />

      <ProviderAreaChart
        titleAr="تطور الإيرادات والحجوزات"
        titleEn="Revenue & Bookings Growth"
        metricLabelAr="ج.م إجمالي الإيرادات"
        metricLabelEn="EGP Revenue"
        totalValue={stats.totalRevenueEgp || 0}
      />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">
            📊 {isAr ? 'جدول مؤشرات الأداء التجاري' : 'Commercial KPIs Table'}
          </h2>
          <button
            type="button"
            onClick={exportCsv}
            className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 py-2 text-xs font-black text-white shadow-xs cursor-pointer"
          >
            ⬇ {isAr ? 'تصدير ملف Excel' : 'Export Excel'}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                <th className="py-2.5 text-start">{isAr ? 'المؤشر' : 'Metric'}</th>
                <th className="py-2.5 text-start">{isAr ? 'القيمة الحالية' : 'Current Value'}</th>
                <th className="py-2.5 text-start">{isAr ? 'الحالة' : 'Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {[
                { m: isAr ? 'الأصناف النشطة في المنيو' : 'Active Menu Items', v: menuItems.filter((m) => m.available !== false).length },
                { m: isAr ? 'الريلز المنشورة' : 'Published Reels', v: reels.filter((r) => r.status !== 'hidden').length },
                { m: isAr ? 'العروض الفعالة' : 'Active Offers', v: stats.activeOffersCount || 0 },
                { m: isAr ? 'إجمالي الإيرادات المسجلة' : 'Recorded Revenue', v: `${Number(stats.totalRevenueEgp || 0).toLocaleString(isAr ? 'ar-EG' : 'en-US')} EGP` },
              ].map((row) => (
                <tr key={row.m}>
                  <td className="py-3 font-black text-[#0D2447]">{row.m}</td>
                  <td className="py-3 font-extrabold text-[#0077CC]">{row.v}</td>
                  <td className="py-3">
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700">
                      {isAr ? 'محدّث لحظياً' : 'Live'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function RestaurantProfileTab({ isAr, providerCtx, profile, onUpdated, notify }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    nameAr: profile?.nameAr || '',
    nameEn: profile?.nameEn || '',
    cuisineAr: profile?.cuisineAr || '',
    addressAr: profile?.addressAr || '',
    openingHours: profile?.openingHours || '12:00 ظهراً - 01:00 صباحاً',
    seatingCapacity: profile?.seatingCapacity || 80,
    avgMealPriceEgp: profile?.avgMealPriceEgp || 650,
    phone: profile?.phone || '',
    descriptionAr: profile?.descriptionAr || '',
  });

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await restaurantProviderApi.updateProfile({ ...providerCtx, ...form });
      setModalOpen(false);
      notify(isAr ? 'تم حفظ بيانات الملف التعريفي للمطعم بنجاح.' : 'Restaurant profile saved.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSaving(false);
    }
  };

  const rows = [
    { k: isAr ? 'اسم المطعم (بالعربية)' : 'Name (AR)', v: profile?.nameAr || '—' },
    { k: isAr ? 'اسم المطعم (بالإنجليزية)' : 'Name (EN)', v: profile?.nameEn || '—' },
    { k: isAr ? 'نوع المطبخ' : 'Cuisine', v: profile?.cuisineAr || '—' },
    { k: isAr ? 'العنوان التفصيلي' : 'Address', v: profile?.addressAr || '—' },
    { k: isAr ? 'ساعات العمل اليومية' : 'Opening Hours', v: profile?.openingHours || '—' },
    { k: isAr ? 'رقم الحجوزات والتواصل' : 'Phone', v: profile?.phone || '—' },
    { k: isAr ? 'نبذة عن المطعم' : 'Description', v: profile?.descriptionAr || '—' },
  ];

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'السعة الاستيعابية' : 'Seating', value: profile?.seatingCapacity || 0, unit: isAr ? 'مقعد' : 'seats', icon: '🪑', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'متوسط سعر الفرد' : 'Avg / Guest', value: profile?.avgMealPriceEgp || 0, unit: 'EGP', icon: '💰', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'نوع المطبخ' : 'Cuisine', value: profile?.cuisineAr || '—', icon: '🍽️', bg: 'bg-[#E6FBF6]' },
        ]}
      />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">
            🏪 {isAr ? 'جدول بيانات الملف التعريفي للمطعم' : 'Restaurant Profile Details'}
          </h2>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 py-2 text-xs font-black text-white shadow-xs cursor-pointer"
          >
            ✏️ {isAr ? 'تعديل الملف التعريفي' : 'Edit Profile'}
          </button>
        </div>

        <div className="overflow-x-auto">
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
      </div>

      <DashboardModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-xl"
        title={isAr ? '✏️ تعديل الملف التعريفي للمطعم' : 'Edit Restaurant Profile'}
      >
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'اسم المطعم (بالعربية)' : 'Name (AR)'}</label>
              <input type="text" value={form.nameAr} onChange={(e) => setForm((p) => ({ ...p, nameAr: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'اسم المطعم (بالإنجليزية)' : 'Name (EN)'}</label>
              <input type="text" value={form.nameEn} onChange={(e) => setForm((p) => ({ ...p, nameEn: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'نوع المطبخ' : 'Cuisine'}</label>
              <input type="text" value={form.cuisineAr} onChange={(e) => setForm((p) => ({ ...p, cuisineAr: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'رقم التواصل' : 'Phone'}</label>
              <input type="text" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'العنوان' : 'Address'}</label>
              <input type="text" value={form.addressAr} onChange={(e) => setForm((p) => ({ ...p, addressAr: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'ساعات العمل' : 'Hours'}</label>
              <input type="text" value={form.openingHours} onChange={(e) => setForm((p) => ({ ...p, openingHours: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'السعة (مقعد)' : 'Capacity'}</label>
              <input type="number" min={0} value={form.seatingCapacity} onChange={(e) => setForm((p) => ({ ...p, seatingCapacity: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'متوسط الفرد (ج.م)' : 'Avg Price'}</label>
              <input type="number" min={0} value={form.avgMealPriceEgp} onChange={(e) => setForm((p) => ({ ...p, avgMealPriceEgp: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
            </div>
          </div>
          <div>
            <label className="mb-1 block font-bold">{isAr ? 'نبذة عن المطعم' : 'Description'}</label>
            <textarea rows={3} value={form.descriptionAr} onChange={(e) => setForm((p) => ({ ...p, descriptionAr: e.target.value }))} className="w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] p-3 outline-none" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" disabled={saving} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer">{saving ? '...' : isAr ? 'حفظ التغييرات' : 'Save'}</button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}

export function RestaurantSettingsTab({ isAr, providerCtx, settings, onUpdated, notify }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    operationalStatus: settings?.operationalStatus || 'open',
    instantBooking: settings?.instantBooking ?? true,
    autoConfirm: settings?.autoConfirm ?? false,
    depositPercent: settings?.depositPercent ?? 0,
    cancellationHours: settings?.cancellationHours ?? 12,
    tableTurnMinutes: settings?.tableTurnMinutes ?? 90,
    dressCode: settings?.dressCode || 'Smart Casual',
    notifyEmail: settings?.notifyEmail ?? true,
    notifyNewBooking: settings?.notifyNewBooking ?? true,
    notifyNewReview: settings?.notifyNewReview ?? true,
  });

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await restaurantProviderApi.updateSettings({ ...providerCtx, ...form });
      setModalOpen(false);
      notify(isAr ? 'تم حفظ الإعدادات التشغيلية بنجاح.' : 'Settings saved.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSaving(false);
    }
  };

  const rows = [
    { k: isAr ? 'حالة استقبال الطلبات' : 'Operational Status', v: settings?.operationalStatus === 'closed' ? (isAr ? 'مغلق مؤقتاً' : 'Closed') : settings?.operationalStatus === 'busy' ? (isAr ? 'مزدحم' : 'Busy') : (isAr ? 'مفتوح ويستقبل الحجوزات' : 'Open') },
    { k: isAr ? 'الحجز الفوري' : 'Instant Booking', v: settings?.instantBooking !== false ? (isAr ? 'مفعّل' : 'Enabled') : (isAr ? 'معطّل' : 'Disabled') },
    { k: isAr ? 'التأكيد التلقائي' : 'Auto Confirm', v: settings?.autoConfirm ? (isAr ? 'مفعّل' : 'Enabled') : (isAr ? 'يدوي' : 'Manual') },
    { k: isAr ? 'نسبة التأمين' : 'Deposit', v: `${settings?.depositPercent || 0}%` },
    { k: isAr ? 'مهلة الإلغاء المجاني' : 'Cancellation Window', v: `${settings?.cancellationHours || 12} ${isAr ? 'ساعة' : 'hrs'}` },
    { k: isAr ? 'مدة الطاولة القياسية' : 'Table Turn', v: `${settings?.tableTurnMinutes || 90} ${isAr ? 'دقيقة' : 'min'}` },
    { k: isAr ? 'قواعد اللبس' : 'Dress Code', v: settings?.dressCode || 'Smart Casual' },
  ];

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'نسبة التأمين' : 'Deposit', value: `${settings?.depositPercent || 0}%`, icon: '💳', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'مهلة الإلغاء' : 'Cancel Window', value: settings?.cancellationHours || 12, unit: isAr ? 'ساعة' : 'hrs', icon: '⏱️', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'مدة الطاولة' : 'Table Turn', value: settings?.tableTurnMinutes || 90, unit: isAr ? 'دقيقة' : 'min', icon: '🪑', bg: 'bg-[#E6FBF6]' },
        ]}
      />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">
            ⚙️ {isAr ? 'جدول إعدادات التشغيل والتنبيهات' : 'Operational Settings Table'}
          </h2>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 py-2 text-xs font-black text-white shadow-xs cursor-pointer"
          >
            ⚙️ {isAr ? 'تعديل الإعدادات' : 'Edit Settings'}
          </button>
        </div>

        <div className="overflow-x-auto">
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
      </div>

      <DashboardModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-xl"
        title={isAr ? '⚙️ تعديل إعدادات التشغيل والتنبيهات' : 'Edit Settings'}
      >
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-bold">{isAr ? 'حالة استقبال الطلبات الآن' : 'Live Status'}</label>
            <select value={form.operationalStatus} onChange={(e) => setForm((p) => ({ ...p, operationalStatus: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none">
              <option value="open">{isAr ? '🟢 مفتوح ويستقبل الحجوزات' : 'Open'}</option>
              <option value="busy">{isAr ? '🟡 مزدحم' : 'Busy'}</option>
              <option value="closed">{isAr ? '🔴 مغلق مؤقتاً' : 'Closed'}</option>
            </select>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'التأمين (%)' : 'Deposit %'}</label>
              <input type="number" min={0} max={100} value={form.depositPercent} onChange={(e) => setForm((p) => ({ ...p, depositPercent: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'الإلغاء (ساعة)' : 'Cancel hrs'}</label>
              <input type="number" min={0} value={form.cancellationHours} onChange={(e) => setForm((p) => ({ ...p, cancellationHours: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
            </div>
            <div>
              <label className="mb-1 block font-bold">{isAr ? 'الطاولة (د)' : 'Turn min'}</label>
              <input type="number" min={30} value={form.tableTurnMinutes} onChange={(e) => setForm((p) => ({ ...p, tableTurnMinutes: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
            </div>
          </div>
          <div className="space-y-2 pt-1">
            {[
              { key: 'instantBooking', ar: 'تفعيل الحجز الفوري عبر ترافورا', en: 'Enable Instant Booking' },
              { key: 'autoConfirm', ar: 'تأكيد الحجوزات تلقائياً', en: 'Auto-Confirm Bookings' },
              { key: 'notifyNewBooking', ar: 'تنبيه فوري عند حجز جديد', en: 'Alert on New Reservations' },
              { key: 'notifyEmail', ar: 'ملخص يومي عبر البريد الإلكتروني', en: 'Daily Email Summary' },
            ].map((item) => (
              <label key={item.key} className="flex items-center justify-between rounded-xl border border-[#E3EEF8] bg-[#F8FBFF] px-3 py-2 cursor-pointer">
                <span className="font-bold text-[#0D2447]">{isAr ? item.ar : item.en}</span>
                <input type="checkbox" checked={Boolean(form[item.key])} onChange={(e) => setForm((p) => ({ ...p, [item.key]: e.target.checked }))} className="h-4 w-4 accent-[#0099FF]" />
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" disabled={saving} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer">{saving ? '...' : isAr ? 'حفظ الإعدادات' : 'Save'}</button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}

export function RestaurantSupportTab({ isAr, providerCtx, supportTickets, onUpdated, notify }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    subject: '',
    category: 'bookings',
    priority: 'normal',
    message: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.message.trim()) return;
    setSubmitting(true);
    try {
      await restaurantProviderApi.createSupportTicket({ ...providerCtx, ...form });
      setModalOpen(false);
      setForm({ subject: '', category: 'bookings', priority: 'normal', message: '' });
      notify(isAr ? 'تم إرسال تذكرة الدعم لفريق ترافورا بنجاح!' : 'Support ticket submitted!');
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
          { label: isAr ? 'إجمالي التذاكر' : 'Total Tickets', value: supportTickets.length, icon: '📩', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'تذاكر مفتوحة' : 'Open Tickets', value: supportTickets.filter((t) => t.status === 'open').length, icon: '🎧', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'دعم الشركاء' : 'Partner SLA', value: '24/7', icon: '⚡', bg: 'bg-[#E6FBF6]' },
        ]}
      />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">
            🎧 {isAr ? 'جدول تذاكر الدعم الفني' : 'Support Tickets Table'}
          </h2>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 text-xs font-black text-white shadow-xs cursor-pointer"
          >
            <span>+</span>
            <span>{isAr ? 'فتح تذكرة دعم جديدة' : 'New Support Ticket'}</span>
          </button>
        </div>

        {supportTickets.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">
            {isAr ? 'لا توجد تذاكر دعم مفتوحة حالياً. فريقنا متاح 24/7 على partners@travora.eg' : 'No support tickets yet.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                  <th className="py-2.5 text-start">{isAr ? 'المرجع' : 'Ref'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الموضوع' : 'Subject'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'القسم' : 'Category'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الأولوية' : 'Priority'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {supportTickets.map((t) => (
                  <tr key={t.id} className="hover:bg-[#F8FBFF]/80">
                    <td className="py-3 font-mono font-black text-[#0099FF]">{t.reference}</td>
                    <td className="py-3">
                      <div className="font-black text-[#0D2447]">{t.subject}</div>
                      <div className="mt-0.5 max-w-md truncate text-[10.5px] text-[#64748B]">{t.message}</div>
                    </td>
                    <td className="py-3 text-[#475569]">{t.category}</td>
                    <td className="py-3 font-bold">{t.priority}</td>
                    <td className="py-3">
                      <span className="rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-[10px] font-extrabold text-sky-700">
                        {isAr ? 'مفتوحة' : 'Open'}
                      </span>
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
        title={isAr ? '🎧 فتح تذكرة دعم فني جديدة' : 'Open Support Ticket'}
      >
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <input
            type="text"
            required
            value={form.subject}
            onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
            placeholder={isAr ? 'عنوان المشكلة أو الاستفسار *' : 'Subject *'}
            className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none"
          />
          <div className="grid grid-cols-2 gap-3">
            <select value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none">
              <option value="bookings">{isAr ? 'الحجوزات والمدفوعات' : 'Bookings & Payouts'}</option>
              <option value="reels">{isAr ? 'الريلز والترويج' : 'Reels'}</option>
              <option value="account">{isAr ? 'الحساب والتوثيق' : 'Account'}</option>
              <option value="technical">{isAr ? 'مشكلة تقنية' : 'Technical'}</option>
            </select>
            <select value={form.priority} onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none">
              <option value="normal">{isAr ? 'أولوية عادية' : 'Normal'}</option>
              <option value="high">{isAr ? 'عاجل' : 'High'}</option>
              <option value="low">{isAr ? 'استفسار عام' : 'Low'}</option>
            </select>
          </div>
          <textarea
            rows={4}
            required
            value={form.message}
            onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
            placeholder={isAr ? 'اشرح تفاصيل طلبك...' : 'Describe your issue...'}
            className="w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] p-3 outline-none"
          />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" disabled={submitting} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer">{submitting ? '...' : isAr ? 'إرسال التذكرة' : 'Submit'}</button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}
