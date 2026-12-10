import { useState } from 'react';
import { ReelVideoUploader } from '../../../shared/components/ReelVideoUploader';
import {
  REEL_CATEGORY_OPTIONS,
  REEL_CITY_OPTIONS,
  REEL_VISUAL_PRESETS,
} from '../models/reelsModel';

export function PublishReelModal({ onClose, onPublish }) {
  const [form, setForm] = useState({
    titleAr: '',
    placeNameAr: '',
    citySlug: 'cairo',
    categoryAr: 'آثار وحضارة',
    shortInfoAr: '',
    tagsAr: '',
    mediaKey: 'pyramids',
    estimatedBudgetEgp: 2200,
    assetId: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const city = REEL_CITY_OPTIONS.find((c) => c.slug === form.citySlug) || REEL_CITY_OPTIONS[0];
      await onPublish({
        ...form,
        cityNameAr: city.nameAr,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'تعذر نشر الريل السياحي');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D2447]/55 p-3 sm:p-5 backdrop-blur-sm font-['Cairo']"
    >
      <div className="w-full max-w-lg rounded-3xl border border-[#DCEBFA] bg-white p-5 text-[#0D2447] shadow-[0_24px_60px_rgba(13,36,71,0.32)]">
        <div className="flex items-center justify-between border-b border-[#DCEBFA] pb-3">
          <div>
            <h2 className="text-base font-black text-[#0D2447]">🎬 شارك تجربتك السياحية كريل</h2>
            <p className="text-[11px] text-[#64748B]">
              ارفع فيديو قصير لتجربتك ليظهر للمسافرين ويساعدهم على اكتشاف أجمل الأماكن.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] text-xs font-black text-[#475569] hover:bg-red-50 hover:text-red-600"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-3.5 space-y-3 max-h-[75vh] overflow-y-auto px-0.5">
          <ReelVideoUploader
            isAr
            onAssetReady={(asset) => setForm((p) => ({ ...p, assetId: asset.id }))}
          />

          <div>
            <label className="mb-1 block text-xs font-bold text-[#0D2447]">عنوان التجربة *</label>
            <input
              type="text"
              required
              value={form.titleAr}
              onChange={(e) => setForm((p) => ({ ...p, titleAr: e.target.value }))}
              placeholder="مثال: صباح هادئ ومذهل فوق بالون الأقصر الطائر"
              className="h-9 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] px-3 text-xs outline-none focus:border-[#0099FF] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#0D2447]">اسم المكان *</label>
              <input
                type="text"
                required
                value={form.placeNameAr}
                onChange={(e) => setForm((p) => ({ ...p, placeNameAr: e.target.value }))}
                placeholder="مثال: البر الغربي - الأقصر"
                className="h-9 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] px-3 text-xs outline-none focus:border-[#0099FF] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#0D2447]">المدينة</label>
              <select
                value={form.citySlug}
                onChange={(e) => setForm((p) => ({ ...p, citySlug: e.target.value }))}
                className="h-9 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] px-2.5 text-xs outline-none focus:border-[#0099FF] focus:bg-white"
              >
                {REEL_CITY_OPTIONS.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.nameAr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#0D2447]">التصنيف</label>
              <select
                value={form.categoryAr}
                onChange={(e) => setForm((p) => ({ ...p, categoryAr: e.target.value }))}
                className="h-9 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] px-2.5 text-xs outline-none focus:border-[#0099FF] focus:bg-white"
              >
                {REEL_CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#0D2447]">الخلفية البصرية</label>
              <select
                value={form.mediaKey}
                onChange={(e) => setForm((p) => ({ ...p, mediaKey: e.target.value }))}
                className="h-9 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] px-2.5 text-xs outline-none focus:border-[#0099FF] focus:bg-white"
              >
                {REEL_VISUAL_PRESETS.map((v) => (
                  <option key={v.key} value={v.key}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#0D2447]">
              معلومة قصيرة عن المكان (تظهر في البطاقة السفلية) *
            </label>
            <textarea
              required
              rows={2}
              value={form.shortInfoAr}
              onChange={(e) => setForm((p) => ({ ...p, shortInfoAr: e.target.value }))}
              placeholder="اكتب معلومة مختصرة ومفيدة تساعد المسافرين على قرار الحفظ أو بناء خطة..."
              className="w-full rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] p-2.5 text-xs outline-none focus:border-[#0099FF] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#0D2447]">
                وسوم التجربة (اختياري)
              </label>
              <input
                type="text"
                value={form.tagsAr}
                onChange={(e) => setForm((p) => ({ ...p, tagsAr: e.target.value }))}
                placeholder="مغامرة • تصوير • تاريخ • نيل"
                className="h-9 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] px-3 text-xs outline-none focus:border-[#0099FF] focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#0D2447]">
                متوسط التكلفة (ج.م)
              </label>
              <input
                type="number"
                min={300}
                value={form.estimatedBudgetEgp}
                onChange={(e) =>
                  setForm((p) => ({ ...p, estimatedBudgetEgp: Number(e.target.value) }))
                }
                className="h-9 w-full rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] px-3 text-xs outline-none focus:border-[#0099FF] focus:bg-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex h-10 w-full items-center justify-center rounded-xl bg-gradient-to-l from-[#149EF7] to-[#0099FF] text-xs font-black text-white shadow-xs transition hover:-translate-y-0.5 disabled:opacity-60"
          >
            {submitting ? 'جارٍ النشر...' : '🎬 نشر الريل الآن'}
          </button>
        </form>
      </div>
    </div>
  );
}
