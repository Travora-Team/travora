import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { myTripsApi } from '../../MyTrips/api/myTripsApi';

export function ReelPlanModal({
  plan,
  loading,
  days,
  onChangeDays,
  onClose,
}) {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);

  if (!plan && !loading) return null;

  const services = plan?.recommendedServices || {};
  const budget = plan?.budgetBreakdown || {};
  const explanation = plan?.tfidfExplanation || {};

  const handleSaveToMyTrips = async () => {
    setSaving(true);
    try {
      await myTripsApi.saveTripPlan({
        titleAr: `خطة ذكية إلى ${plan?.sourceReel?.place_name_ar || 'مصر'}`,
        cityNameAr: plan?.sourceReel?.city_name_ar || 'القاهرة',
        days: plan?.days || days,
        totalEstimatedEgp: budget.totalEstimatedEgp || 0,
        sourceType: 'reel_tfidf',
        planJson: plan,
      });
      onClose();
      navigate('/my-trips');
    } catch {
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D2447]/55 p-3 sm:p-5 backdrop-blur-sm font-['Cairo']"
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#DCEBFA] bg-white p-5 sm:p-6 text-[#0D2447] shadow-[0_24px_60px_rgba(13,36,71,0.32)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#DCEBFA] pb-3.5">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#99F6E4] bg-[#E8FFFB] px-3 py-0.5 text-[11px] font-extrabold text-[#00806B]">
              <span>✨</span>
              <span>خطة رحلة متكاملة مبنية فورياً من الريل (TF-IDF Cosine Similarity)</span>
            </div>
            <h2 className="mt-1.5 text-lg font-black text-[#0D2447]">
              {loading
                ? 'جارٍ تحليل متجه السمات وبناء خطتك السياحية...'
                : `خطتك الذكية إلى «${plan?.sourceReel?.place_name_ar}»`}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] text-sm font-black text-[#475569] hover:bg-red-50 hover:text-red-600"
          >
            ✕
          </button>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
            <span className="size-10 animate-spin rounded-full border-4 border-[#0099FF] border-t-transparent" />
            <p className="text-xs font-bold text-[#64748B]">
              جارٍ مطابقة سمات الريل مع الفنادق والمطاعم والمرشدين وخدمات النقل في قاعدة البيانات...
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {/* Days Selector & TF-IDF Explanation */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#BCE3FF] bg-[#EEF8FF] p-3.5">
              <div className="max-w-lg">
                <div className="text-xs font-black text-[#0077CC]">
                  لماذا تم ترشيح هذه الخطة لك؟
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#0D2447]/80">
                  {explanation.summaryAr}
                </p>
                {explanation.extractedKeywords?.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {explanation.extractedKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="rounded-md bg-white px-2 py-0.5 text-[10px] font-extrabold text-[#0077CC] border border-[#BCE3FF]"
                      >
                        #{kw}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5 rounded-xl bg-white p-1 border border-[#BCE3FF]">
                {[2, 3, 4].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onChangeDays(d)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                      days === d
                        ? 'bg-[#0099FF] text-white shadow-2xs'
                        : 'text-[#475569] hover:bg-[#F2F7FD]'
                    }`}
                  >
                    {d} أيام
                  </button>
                ))}
              </div>
            </div>

            {/* Matched Real PostgreSQL Services */}
            <div>
              <h3 className="mb-2 text-xs font-black text-[#0D2447]">
                الخدمات المرشحة من شركاء Travora المعتمدين (مطابقة قاعدة البيانات):
              </h3>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {services.hotel && (
                  <div className="rounded-2xl border border-[#DCEBFA] bg-[#F8FAFC] p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold text-[#0099FF]">
                        🏨 إقامة فندقية ({services.hotel.starRating} نجوم)
                      </span>
                      <span className="rounded-full bg-[#E8FFFB] px-2 py-0.5 text-[10px] font-black text-[#00806B]">
                        تطابق {services.hotel.matchPercent}%
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-black text-[#0D2447]">
                      {services.hotel.nameAr}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#64748B]">
                      📍 {services.hotel.cityAr} •{' '}
                      {Number(services.hotel.priceEgp).toLocaleString('ar-EG')} ج.م / ليلة
                    </div>
                  </div>
                )}

                {services.restaurant && (
                  <div className="rounded-2xl border border-[#DCEBFA] bg-[#F8FAFC] p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold text-[#CC6D00]">
                        🍽️ مطعم وضيافة فاخرة
                      </span>
                      <span className="rounded-full bg-[#E8FFFB] px-2 py-0.5 text-[10px] font-black text-[#00806B]">
                        تطابق {services.restaurant.matchPercent}%
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-black text-[#0D2447]">
                      {services.restaurant.nameAr}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#64748B]">
                      📍 {services.restaurant.cityAr} • {services.restaurant.cuisineAr}
                    </div>
                  </div>
                )}

                {services.guide && (
                  <div className="rounded-2xl border border-[#DCEBFA] bg-[#F8FAFC] p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold text-[#00806B]">
                        🧭 مرشد سياحي مرخص
                      </span>
                      <span className="rounded-full bg-[#E8FFFB] px-2 py-0.5 text-[10px] font-black text-[#00806B]">
                        تطابق {services.guide.matchPercent}%
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-black text-[#0D2447]">
                      {services.guide.nameAr}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#64748B]">
                      📍 {services.guide.cityAr} • ترخيص: {services.guide.licenseRef}
                    </div>
                  </div>
                )}

                {services.transport && (
                  <div className="rounded-2xl border border-[#DCEBFA] bg-[#F8FAFC] p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold text-[#0D2447]">
                        🚘 استقبال ونقل VIP
                      </span>
                      <span className="rounded-full bg-[#E8FFFB] px-2 py-0.5 text-[10px] font-black text-[#00806B]">
                        تطابق {services.transport.matchPercent}%
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-black text-[#0D2447]">
                      {services.transport.nameAr}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#64748B]">
                      حتى {services.transport.seats} ركاب •{' '}
                      {Number(services.transport.priceEgp).toLocaleString('ar-EG')} ج.م
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Day-by-Day Itinerary */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-black text-[#0D2447]">
                الجدول الزمني اليومي المقترح ({plan.days} أيام):
              </h3>
              {(plan.itineraryDays || []).map((day) => (
                <div
                  key={day.dayNumber}
                  className="rounded-2xl border border-[#DCEBFA] bg-white p-3.5"
                >
                  <div className="text-xs font-black text-[#0099FF]">{day.titleAr}</div>
                  <div className="mt-2 space-y-1.5">
                    {day.slots.map((slot, idx) => (
                      <div
                        key={idx}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F8FAFC] px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="rounded-lg bg-[#EEF8FF] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#0077CC]">
                            {slot.time}
                          </span>
                          <span className="font-bold text-[#0D2447]">{slot.title}</span>
                        </div>
                        <span className="rounded-full border border-[#DCEBFA] bg-white px-2 py-0.5 text-[10px] font-bold text-[#64748B]">
                          {slot.type}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Budget Summary Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#99F6E4] bg-[#E8FFFB] p-4">
              <div>
                <div className="text-[11px] font-bold text-[#00806B]">
                  التكلفة التقديرية الإجمالية للخطة الكاملة ({plan.days} أيام)
                </div>
                <div className="text-xl font-black text-[#0D2447]">
                  {Number(budget.totalEstimatedEgp || 0).toLocaleString('ar-EG')} ج.م
                </div>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveToMyTrips}
                className="h-10 rounded-xl bg-gradient-to-l from-[#149EF7] to-[#0099FF] px-5 text-xs font-black text-white shadow-xs transition hover:-translate-y-0.5 disabled:opacity-60"
              >
                {saving ? 'جارٍ الحفظ في رحلاتي...' : '✓ اعتماد الخطة وحفظها في رحلاتي'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
