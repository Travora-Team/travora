import { useState } from 'react';
import { DashboardModal, DashboardStatsStrip } from '../../../shared/components/DashboardModal';
import { ProviderAreaChart } from '../../../shared/components/ProviderDashboardShell';
import { guideProviderApi } from '../api/guideApi';

export function GuideProfileTab({ isAr, providerCtx, profile, onUpdated, notify }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    nameAr: profile?.nameAr || '',
    nameEn: profile?.nameEn || '',
    licenseReference: profile?.licenseReference || '',
    cityAr: profile?.cityAr || 'القاهرة والجيزة',
    languages: profile?.languages || 'العربية • الإنجليزية',
    specialties: profile?.specialties || 'الآثار الفرعونية • التاريخ الإسلامي',
    experienceYears: profile?.experienceYears || 5,
    dailyRateEgp: profile?.dailyRateEgp || 3000,
    phone: profile?.phone || '',
    bioAr: profile?.bioAr || '',
  });

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await guideProviderApi.updateProfile({ ...providerCtx, ...form });
      setModalOpen(false);
      notify(isAr ? 'تم حفظ بيانات ملفك المهني بنجاح.' : 'Profile saved.');
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSaving(false);
    }
  };

  const rows = [
    { k: isAr ? 'الاسم الكامل (بالعربية)' : 'Full Name (AR)', v: profile?.nameAr || '—' },
    { k: isAr ? 'الاسم الكامل (بالإنجليزية)' : 'Full Name (EN)', v: profile?.nameEn || '—' },
    { k: isAr ? 'رقم ترخيص الإرشاد السياحي' : 'License No.', v: profile?.licenseReference || '—' },
    { k: isAr ? 'المدينة / نطاق العمل' : 'City', v: profile?.cityAr || '—' },
    { k: isAr ? 'اللغات' : 'Languages', v: profile?.languages || '—' },
    { k: isAr ? 'التخصصات السياحية' : 'Specialties', v: profile?.specialties || '—' },
    { k: isAr ? 'رقم التواصل' : 'Phone', v: profile?.phone || '—' },
    { k: isAr ? 'النبذة المهنية' : 'Bio', v: profile?.bioAr || '—' },
  ];

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'سنوات الخبرة' : 'Experience', value: profile?.experienceYears || 0, unit: isAr ? 'سنوات' : 'yrs', icon: '🏅', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'الأجر اليومي' : 'Daily Rate', value: Number(profile?.dailyRateEgp || 0).toLocaleString(isAr ? 'ar-EG' : 'en-US'), unit: 'EGP', icon: '💰', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'رقم الترخيص' : 'License', value: profile?.licenseReference || '—', icon: '🪪', bg: 'bg-[#E6FBF6]' },
        ]}
      />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">👤 {isAr ? 'جدول بيانات الملف المهني' : 'Professional Guide Profile'}</h2>
          <button type="button" onClick={() => setModalOpen(true)} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 py-2 text-xs font-black text-white shadow-xs cursor-pointer">✏️ {isAr ? 'تعديل الملف المهني' : 'Edit Profile'}</button>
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

      <DashboardModal open={modalOpen} onClose={() => setModalOpen(false)} maxWidth="max-w-xl" title={isAr ? '✏️ تعديل الملف المهني للمرشد' : 'Edit Guide Profile'}>
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className="mb-1 block font-bold">{isAr ? 'الاسم (عربي)' : 'Name (AR)'}</label><input type="text" value={form.nameAr} onChange={(e) => setForm((p) => ({ ...p, nameAr: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'الاسم (إنجليزي)' : 'Name (EN)'}</label><input type="text" value={form.nameEn} onChange={(e) => setForm((p) => ({ ...p, nameEn: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'رقم الترخيص' : 'License'}</label><input type="text" value={form.licenseReference} onChange={(e) => setForm((p) => ({ ...p, licenseReference: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'المدينة' : 'City'}</label><input type="text" value={form.cityAr} onChange={(e) => setForm((p) => ({ ...p, cityAr: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'اللغات (مفصولة بفاصلة)' : 'Languages'}</label><input type="text" value={form.languages} onChange={(e) => setForm((p) => ({ ...p, languages: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'التخصصات' : 'Specialties'}</label><input type="text" value={form.specialties} onChange={(e) => setForm((p) => ({ ...p, specialties: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'سنوات الخبرة' : 'Experience Years'}</label><input type="number" min={0} value={form.experienceYears} onChange={(e) => setForm((p) => ({ ...p, experienceYears: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'الأجر اليومي (ج.م)' : 'Daily Rate (EGP)'}</label><input type="number" min={0} value={form.dailyRateEgp} onChange={(e) => setForm((p) => ({ ...p, dailyRateEgp: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
          </div>
          <div><label className="mb-1 block font-bold">{isAr ? 'رقم التواصل' : 'Phone'}</label><input type="text" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
          <div><label className="mb-1 block font-bold">{isAr ? 'النبذة التعريفية' : 'Bio'}</label><textarea rows={3} value={form.bioAr} onChange={(e) => setForm((p) => ({ ...p, bioAr: e.target.value }))} className="w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] p-3 outline-none" /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" disabled={saving} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer">{saving ? '...' : isAr ? 'حفظ التغييرات' : 'Save'}</button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}

export function GuideReviewsTab({ isAr, providerCtx, reviews, stats, onUpdated, notify }) {
  const [replyReview, setReplyReview] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  const handleReply = async (e) => {
    e.preventDefault();
    if (!replyReview || !replyText.trim()) return;
    setSending(true);
    try {
      await guideProviderApi.replyToReview(replyReview.id, { ...providerCtx, replyText });
      setReplyReview(null);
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
          { label: isAr ? 'إجمالي المراجعات' : 'Total Reviews', value: reviews.length, icon: '💬', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'تم الرد عليها' : 'Replied', value: reviews.filter((r) => r.replyText).length, icon: '✅', bg: 'bg-[#E6FBF6]' },
        ]}
      />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <h2 className="mb-4 text-sm sm:text-base font-black text-[#0D2447]">⭐ {isAr ? 'جدول التقييمات والمراجعات' : 'Traveler Reviews'}</h2>
        {reviews.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">
            {isAr ? 'لا توجد تقييمات حتى الآن. ستظهر هنا مراجعات المسافرين فور انتهاء جولاتهم.' : 'No reviews yet.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                  <th className="py-2.5 text-start">{isAr ? 'المسافر' : 'Traveler'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'التقييم' : 'Rating'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'التعليق' : 'Comment'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'ردك' : 'Your Reply'}</th>
                  <th className="py-2.5 text-end">{isAr ? 'إجراء' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {reviews.map((rv) => (
                  <tr key={rv.id}>
                    <td className="py-3 font-black text-[#0D2447]">{rv.guestName}</td>
                    <td className="py-3 font-black text-amber-500">{'★'.repeat(rv.rating || 5)}</td>
                    <td className="py-3 text-[#475569]">{rv.comment}</td>
                    <td className="py-3 text-[#0077CC] font-semibold">{rv.replyText || '—'}</td>
                    <td className="py-3 text-end"><button type="button" onClick={() => { setReplyReview(rv); setReplyText(rv.replyText || ''); }} className="rounded-lg border border-[#DCEBFA] bg-white px-2.5 py-1 text-[10px] font-extrabold text-[#0077CC] cursor-pointer">💬 {isAr ? 'رد' : 'Reply'}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DashboardModal open={Boolean(replyReview)} onClose={() => setReplyReview(null)} title={isAr ? '💬 الرد على تقييم المسافر' : 'Reply to Review'}>
        <form onSubmit={handleReply} className="space-y-3 text-xs">
          <div className="rounded-xl bg-[#F8FBFF] border border-[#E3EEF8] p-3 text-[#475569]">{replyReview?.comment}</div>
          <textarea rows={4} required value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder={isAr ? 'اكتب ردك للمسافر...' : 'Write reply...'} className="w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] p-3 outline-none" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReplyReview(null)} className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" disabled={sending} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer">{sending ? '...' : isAr ? 'إرسال الرد' : 'Send'}</button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}

export function GuideMessagesTab({ isAr, providerCtx, messages, onUpdated, notify }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({ recipientName: '', subject: '', body: '' });

  const handleSend = async (e) => {
    e.preventDefault();
    if (!form.recipientName.trim() || !form.body.trim()) return;
    setSending(true);
    try {
      await guideProviderApi.addMessage({ ...providerCtx, ...form });
      setModalOpen(false);
      setForm({ recipientName: '', subject: '', body: '' });
      notify(isAr ? 'تم إرسال الرسالة للمسافر بنجاح.' : 'Message sent.');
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
          { label: isAr ? 'إجمالي الرسائل' : 'Total Messages', value: messages.length, icon: '🔔', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'غير مقروءة' : 'Unread', value: messages.filter((m) => !m.read).length, icon: '📩', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'الرسائل المرسلة' : 'Sent', value: messages.filter((m) => m.direction === 'outgoing').length, icon: '✉️', bg: 'bg-[#E6FBF6]' },
        ]}
      />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">🔔 {isAr ? 'جدول الرسائل والإشعارات' : 'Messages & Notifications'}</h2>
          <button type="button" onClick={() => setModalOpen(true)} className="flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 text-xs font-black text-white shadow-xs cursor-pointer">+ {isAr ? 'إرسال رسالة لمسافر' : 'New Message'}</button>
        </div>
        {messages.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">
            {isAr ? 'لا توجد رسائل حالياً. يمكنك إرسال رسالة ترحيب أو تفاصيل التجمع للمسافرين.' : 'No messages yet.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                  <th className="py-2.5 text-start">{isAr ? 'المسافر' : 'Recipient'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الموضوع' : 'Subject'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الرسالة' : 'Message'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {messages.map((m) => (
                  <tr key={m.id}>
                    <td className="py-3 font-black text-[#0D2447]">{m.recipientName}</td>
                    <td className="py-3 font-bold text-[#0077CC]">{m.subject}</td>
                    <td className="py-3 text-[#475569]">{m.body}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DashboardModal open={modalOpen} onClose={() => setModalOpen(false)} title={isAr ? '✉️ إرسال رسالة إلى مسافر' : 'Send Message'}>
        <form onSubmit={handleSend} className="space-y-3 text-xs">
          <input type="text" required value={form.recipientName} onChange={(e) => setForm((p) => ({ ...p, recipientName: e.target.value }))} placeholder={isAr ? 'اسم المسافر أو رقم الحجز *' : 'Traveler Name *'} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
          <input type="text" value={form.subject} onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))} placeholder={isAr ? 'عنوان الرسالة (مثال: نقطة التجمع غداً)' : 'Subject'} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
          <textarea rows={4} required value={form.body} onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))} placeholder={isAr ? 'اكتب رسالتك للمسافر...' : 'Message...'} className="w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] p-3 outline-none" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" disabled={sending} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer">{sending ? '...' : isAr ? 'إرسال' : 'Send'}</button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}

export function GuideReportsTab({ isAr, stats, bookings, tours, reels }) {
  const exportExcel = () => {
    const headers = ['Reference', 'Traveler', 'Tour', 'Date', 'Guests', 'AmountEGP', 'Status'];
    const rows = bookings.map((b) => [b.reference, b.travelerName, b.tourTitle, b.tourDate, b.guestsCount, b.amountEgp || 0, b.status]);
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `travora-guide-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <DashboardStatsStrip
        items={[
          { label: isAr ? 'إجمالي الأرباح' : 'Total Earnings', value: Number(stats.totalRevenueEgp || 0).toLocaleString(isAr ? 'ar-EG' : 'en-US'), unit: 'EGP', icon: '💰', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'إجمالي المسافرين' : 'Travelers Guided', value: stats.totalTravelers || 0, icon: '👥', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'الجولات النشطة' : 'Active Tours', value: tours.filter((t) => t.status !== 'paused').length, icon: '📍', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'مشاهدات الريلز' : 'Reel Views', value: stats.totalReelViews || 0, icon: '👁️', bg: 'bg-[#F1ECFF]' },
        ]}
      />

      <ProviderAreaChart titleAr="أداء الجولات والأرباح" titleEn="Tours & Earnings Performance" metricLabelAr="ج.م إجمالي الأرباح" metricLabelEn="EGP Earnings" totalValue={stats.totalRevenueEgp || 0} />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">📊 {isAr ? 'جدول ملخص الأداء' : 'Performance Summary'}</h2>
          <button type="button" onClick={exportExcel} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 py-2 text-xs font-black text-white shadow-xs cursor-pointer">⬇ {isAr ? 'تصدير ملف Excel' : 'Export Excel'}</button>
        </div>
        <table className="w-full text-xs">
          <tbody className="divide-y divide-[#F1F5F9]">
            <tr><td className="py-3 font-extrabold text-[#64748B]">{isAr ? 'عدد الجولات المنشورة' : 'Published Tours'}</td><td className="py-3 font-black">{tours.length}</td></tr>
            <tr><td className="py-3 font-extrabold text-[#64748B]">{isAr ? 'إجمالي الحجوزات' : 'Total Bookings'}</td><td className="py-3 font-black">{bookings.length}</td></tr>
            <tr><td className="py-3 font-extrabold text-[#64748B]">{isAr ? 'الريلز المنشورة' : 'Published Reels'}</td><td className="py-3 font-black">{reels.length}</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function GuideSettingsTab({ isAr, providerCtx, settings, onUpdated, notify }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    availabilityStatus: settings?.availabilityStatus || 'available',
    instantBooking: settings?.instantBooking ?? true,
    autoConfirm: settings?.autoConfirm ?? false,
    cancellationHours: settings?.cancellationHours ?? 24,
    maxDailyTours: settings?.maxDailyTours ?? 2,
    notifyEmail: settings?.notifyEmail ?? true,
    notifyNewBooking: settings?.notifyNewBooking ?? true,
  });

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await guideProviderApi.updateSettings({ ...providerCtx, ...form });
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
          { label: isAr ? 'حالة التوافر' : 'Status', value: settings?.availabilityStatus === 'busy' ? (isAr ? 'مشغول' : 'Busy') : (isAr ? 'متاح' : 'Available'), icon: '🟢', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'مهلة الإلغاء' : 'Cancel Window', value: settings?.cancellationHours || 24, unit: isAr ? 'ساعة' : 'hrs', icon: '⏱️', bg: 'bg-[#E8F4FF]' },
          { label: isAr ? 'أقصى جولات يومياً' : 'Max Daily Tours', value: settings?.maxDailyTours || 2, icon: '📍', bg: 'bg-[#FFF4E5]' },
        ]}
      />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">⚙️ {isAr ? 'جدول إعدادات المرشد' : 'Guide Settings'}</h2>
          <button type="button" onClick={() => setModalOpen(true)} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 py-2 text-xs font-black text-white shadow-xs cursor-pointer">⚙️ {isAr ? 'تعديل الإعدادات' : 'Edit Settings'}</button>
        </div>
        <table className="w-full text-xs">
          <tbody className="divide-y divide-[#F1F5F9]">
            <tr><td className="w-1/3 py-3 font-extrabold text-[#64748B]">{isAr ? 'الحجز الفوري' : 'Instant Booking'}</td><td className="py-3 font-black">{settings?.instantBooking !== false ? (isAr ? 'مفعّل' : 'Enabled') : (isAr ? 'معطّل' : 'Disabled')}</td></tr>
            <tr><td className="py-3 font-extrabold text-[#64748B]">{isAr ? 'التأكيد التلقائي' : 'Auto Confirm'}</td><td className="py-3 font-black">{settings?.autoConfirm ? (isAr ? 'مفعّل' : 'Enabled') : (isAr ? 'يدوي' : 'Manual')}</td></tr>
            <tr><td className="py-3 font-extrabold text-[#64748B]">{isAr ? 'تنبيهات الحجز الجديد' : 'Booking Alerts'}</td><td className="py-3 font-black">{settings?.notifyNewBooking !== false ? (isAr ? 'مفعّلة' : 'On') : (isAr ? 'معطّلة' : 'Off')}</td></tr>
          </tbody>
        </table>
      </div>

      <DashboardModal open={modalOpen} onClose={() => setModalOpen(false)} title={isAr ? '⚙️ تعديل الإعدادات' : 'Edit Settings'}>
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="mb-1 block font-bold">{isAr ? 'حالة التوافر' : 'Status'}</label><select value={form.availabilityStatus} onChange={(e) => setForm((p) => ({ ...p, availabilityStatus: e.target.value }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-2.5 outline-none"><option value="available">{isAr ? 'متاح للجولات' : 'Available'}</option><option value="busy">{isAr ? 'مشغول مؤقتاً' : 'Busy'}</option></select></div>
            <div><label className="mb-1 block font-bold">{isAr ? 'مهلة الإلغاء (ساعة)' : 'Cancel Hours'}</label><input type="number" min={0} value={form.cancellationHours} onChange={(e) => setForm((p) => ({ ...p, cancellationHours: Number(e.target.value) }))} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" /></div>
          </div>
          {[
            { key: 'instantBooking', ar: 'تفعيل الحجز الفوري عبر ترافورا', en: 'Instant Booking' },
            { key: 'autoConfirm', ar: 'تأكيد الحجوزات تلقائياً', en: 'Auto Confirm' },
            { key: 'notifyNewBooking', ar: 'تنبيه عند وصول حجز جديد', en: 'New Booking Alerts' },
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

export function GuideSupportTab({ isAr, providerCtx, supportTickets, onUpdated, notify }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ subject: '', category: 'bookings', priority: 'normal', message: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.message.trim()) return;
    setSubmitting(true);
    try {
      await guideProviderApi.createSupportTicket({ ...providerCtx, ...form });
      setModalOpen(false);
      setForm({ subject: '', category: 'bookings', priority: 'normal', message: '' });
      notify(isAr ? 'تم إرسال تذكرة الدعم بنجاح.' : 'Ticket submitted.');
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
          { label: isAr ? 'تذاكر مفتوحة' : 'Open', value: supportTickets.filter((t) => t.status === 'open').length, icon: '🎧', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'دعم المرشدين' : 'Support', value: '24/7', icon: '⚡', bg: 'bg-[#E6FBF6]' },
        ]}
      />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">🎧 {isAr ? 'جدول تذاكر الدعم والمساعدة' : 'Support Tickets'}</h2>
          <button type="button" onClick={() => setModalOpen(true)} className="flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 text-xs font-black text-white shadow-xs cursor-pointer">+ {isAr ? 'فتح تذكرة دعم جديدة' : 'New Ticket'}</button>
        </div>
        {supportTickets.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DCEBFA] bg-[#F8FBFF] p-10 text-center text-xs font-bold text-[#64748B]">
            {isAr ? 'لا توجد تذاكر دعم مفتوحة حالياً. فريقنا متاح 24/7 لمساعدتك.' : 'No tickets yet.'}
          </div>
        ) : (
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#EEF4FA] text-[11px] font-extrabold text-[#94A3B8]">
                <th className="py-2.5 text-start">{isAr ? 'المرجع' : 'Ref'}</th>
                <th className="py-2.5 text-start">{isAr ? 'الموضوع' : 'Subject'}</th>
                <th className="py-2.5 text-start">{isAr ? 'الحالة' : 'Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {supportTickets.map((t) => (
                <tr key={t.id}>
                  <td className="py-3 font-mono font-black text-[#0099FF]">{t.reference}</td>
                  <td className="py-3 font-black text-[#0D2447]">{t.subject}</td>
                  <td className="py-3"><span className="rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-[10px] font-extrabold text-sky-700">{isAr ? 'مفتوحة' : 'Open'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <DashboardModal open={modalOpen} onClose={() => setModalOpen(false)} title={isAr ? '🎧 فتح تذكرة دعم جديدة' : 'Open Support Ticket'}>
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <input type="text" required value={form.subject} onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))} placeholder={isAr ? 'عنوان المشكلة أو الاستفسار *' : 'Subject *'} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
          <textarea rows={4} required value={form.message} onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))} placeholder={isAr ? 'اشرح تفاصيل طلبك...' : 'Message...'} className="w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] p-3 outline-none" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" disabled={submitting} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer">{submitting ? '...' : isAr ? 'إرسال' : 'Submit'}</button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}
