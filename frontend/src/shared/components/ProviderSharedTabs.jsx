import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardModal, DashboardStatsStrip } from './DashboardModal';
import { ReelVideoUploader } from './ReelVideoUploader';

const CITIES = [
  { slug: 'cairo', ar: 'القاهرة' },
  { slug: 'giza', ar: 'الجيزة' },
  { slug: 'luxor', ar: 'الأقصر' },
  { slug: 'aswan', ar: 'أسوان' },
  { slug: 'alexandria', ar: 'الإسكندرية' },
  { slug: 'sharm-el-sheikh', ar: 'شرم الشيخ' },
  { slug: 'hurghada', ar: 'الغردقة' },
];

const MEDIA_THEMES = [
  { id: 'pyramids', ar: 'أهرامات الجيزة', en: 'Giza Pyramids' },
  { id: 'nile-dinner', ar: 'عشاء النيل الفاخر', en: 'Nile Dinner' },
  { id: 'luxor', ar: 'معابد الأقصر', en: 'Luxor Temples' },
  { id: 'cairo', ar: 'إطلالة القاهرة', en: 'Cairo View' },
  { id: 'khan-el-khalili', ar: 'خان الخليلي', en: 'Khan El Khalili' },
  { id: 'nile', ar: 'أجواء النيل والغروب', en: 'Nile Sunset' },
  { id: 'sharm', ar: 'البحر الأحمر وشرم', en: 'Red Sea' },
];

export function ProviderReelsTab({
  isAr,
  providerCtx,
  providerName,
  reels = [],
  onUpdated,
  notify,
  api,
  defaults = {},
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const makeDefaultForm = () => ({
    titleAr: '',
    placeNameAr: providerName || '',
    citySlug: defaults.citySlug || 'cairo',
    cityNameAr: defaults.cityNameAr || 'القاهرة',
    categoryAr: defaults.categoryAr || 'فخامة وضيافة',
    shortInfoAr: '',
    tagsAr: defaults.tagsAr || 'سياحة • مصر • تجارب',
    mediaKey: defaults.mediaKey || 'pyramids',
    videoUrl: '',
    assetId: null,
    durationSeconds: 20,
    estimatedBudgetEgp: defaults.estimatedBudgetEgp || 1500,
    bestTimeAr: defaults.bestTimeAr || '08:00 مساءً',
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

  const openEdit = (rl) => {
    setEditingId(rl.id);
    setForm({
      titleAr: rl.title_ar || '',
      placeNameAr: rl.place_name_ar || providerName || '',
      citySlug: rl.city_slug || defaults.citySlug || 'cairo',
      cityNameAr: rl.city_name_ar || defaults.cityNameAr || 'القاهرة',
      categoryAr: rl.category_ar || defaults.categoryAr || 'فخامة وضيافة',
      shortInfoAr: rl.short_info_ar || '',
      tagsAr: rl.tags_ar || '',
      mediaKey: rl.media_key || defaults.mediaKey || 'pyramids',
      videoUrl: rl.video_url || '',
      assetId: rl.asset_id || null,
      durationSeconds: rl.duration_seconds || 20,
      estimatedBudgetEgp: rl.estimated_budget_egp || 1500,
      bestTimeAr: rl.best_time_ar || '08:00 مساءً',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.titleAr.trim()) return;
    setSubmitting(true);
    try {
      if (editingId) {
        await api.updateReel(editingId, form);
        notify(isAr ? 'تم تحديث الريل بنجاح.' : 'Reel updated.');
      } else {
        await api.createReel({ ...providerCtx, ...form });
        notify(isAr ? 'تم نشر الريل بنجاح وسيظهر للمسافرين في قسم الريلز.' : 'Reel published!');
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
      await api.updateReel(rl.id, { status: rl.status === 'hidden' ? 'published' : 'hidden' });
      await onUpdated();
    } catch (err) {
      notify(err.message, true);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteReel(id);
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
          { label: isAr ? 'منشور حالياً' : 'Live', value: liveCount, icon: '🟢', bg: 'bg-[#E6FBF6]' },
          { label: isAr ? 'إجمالي المشاهدات' : 'Views', value: totalViews, icon: '👁️', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'إجمالي الإعجابات' : 'Likes', value: totalLikes, icon: '❤️', bg: 'bg-[#F1ECFF]' },
        ]}
      />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-black text-[#0D2447]">
              🎥 {isAr ? 'جدول الريلز الترويجية' : 'Promotional Reels Table'}
            </h2>
            <p className="text-[11px] font-semibold text-[#64748B]">
              {isAr ? 'فيديوهاتك القصيرة المعروضة للمسافرين بجودة تلقائية عالية' : 'Your short videos shown to travelers'}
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
                  <th className="py-2.5 text-start">{isAr ? 'عنوان الريل' : 'Title'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'المدينة' : 'City'}</th>
                  <th className="py-2.5 text-start">{isAr ? 'الجودة' : 'Quality'}</th>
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
                        <button type="button" onClick={() => toggleStatus(rl)} className="rounded-lg border border-[#DCEBFA] bg-white px-2 py-1 text-[10px] font-extrabold text-[#0077CC] cursor-pointer">
                          {rl.status !== 'hidden' ? (isAr ? 'إخفاء' : 'Hide') : (isAr ? 'نشر' : 'Publish')}
                        </button>
                        <button type="button" onClick={() => openEdit(rl)} className="rounded-lg border border-[#DCEBFA] bg-white px-2 py-1 text-[10px] font-extrabold cursor-pointer">
                          ✏️ {isAr ? 'تعديل' : 'Edit'}
                        </button>
                        <button type="button" onClick={() => handleDelete(rl.id)} className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-extrabold text-rose-600 cursor-pointer">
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
        subtitle={isAr ? 'ارفع فيديو قصير ليظهر للمسافرين ويزيد التفاعل والحجوزات' : 'Upload a short video to attract travelers'}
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
              <label className="mb-1 block font-bold">{isAr ? 'متوسط التكلفة (ج.م)' : 'Est. Budget'}</label>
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
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer">
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button type="submit" disabled={submitting} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer disabled:opacity-60">
              {submitting ? '...' : editingId ? (isAr ? 'حفظ التعديلات' : 'Save') : (isAr ? '🎬 نشر الريل الآن' : 'Publish Reel')}
            </button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}

export function ProviderSupportTab({ isAr, providerCtx, supportTickets = [], onUpdated, notify, api }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ subject: '', category: 'bookings', priority: 'normal', message: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.message.trim()) return;
    setSubmitting(true);
    try {
      await api.createSupportTicket({ ...providerCtx, ...form });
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
          { label: isAr ? 'تذاكر مفتوحة' : 'Open', value: supportTickets.filter((t) => t.status === 'open').length, icon: '🎧', bg: 'bg-[#FFF4E5]' },
          { label: isAr ? 'دعم الشركاء' : 'Support', value: '24/7', icon: '⚡', bg: 'bg-[#E6FBF6]' },
        ]}
      />

      <div className="rounded-3xl border border-[#E3EEF8] bg-white p-5 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm sm:text-base font-black text-[#0D2447]">
            🎧 {isAr ? 'جدول تذاكر الدعم والمساعدة' : 'Support Tickets Table'}
          </h2>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-4 text-xs font-black text-white shadow-xs cursor-pointer"
          >
            <span>+</span>
            <span>{isAr ? 'فتح تذكرة دعم جديدة' : 'New Ticket'}</span>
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

      <DashboardModal open={modalOpen} onClose={() => setModalOpen(false)} title={isAr ? '🎧 فتح تذكرة دعم جديدة' : 'Open Support Ticket'}>
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <input type="text" required value={form.subject} onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))} placeholder={isAr ? 'عنوان المشكلة أو الاستفسار *' : 'Subject *'} className="h-10 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] px-3 outline-none" />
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
          <textarea rows={4} required value={form.message} onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))} placeholder={isAr ? 'اشرح تفاصيل طلبك...' : 'Describe your issue...'} className="w-full rounded-xl border border-[#DCEBFA] bg-[#F8FBFF] p-3 outline-none" />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-full border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" disabled={submitting} className="rounded-full bg-gradient-to-l from-[#00C4FF] to-[#007BFF] px-5 py-2 font-black text-white cursor-pointer">{submitting ? '...' : isAr ? 'إرسال التذكرة' : 'Submit'}</button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
}
