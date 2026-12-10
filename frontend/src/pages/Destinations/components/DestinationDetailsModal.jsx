import { useState } from 'react';
import { Link } from 'react-router-dom';
import { resolveDestinationImage } from '../models/destinationsModel';

export function DestinationDetailsModal({ details, loading, onClose, onSavePlan }) {
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  if (!details && !loading) return null;

  const dest = details?.destination;
  const hotels = details?.hotels || [];
  const restaurants = details?.restaurants || [];
  const guides = details?.guides || [];
  const transportServices = details?.transportServices || [];
  const activities = details?.activities || [];

  const handleSave = async () => {
    if (!dest) return;
    setSaving(true);
    try {
      await onSavePlan(dest);
      setSavedMsg('تم حفظ خطة الوجهة في قسم «رحلاتي» بنجاح!');
    } catch {
      // ignore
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
        {loading ? (
          <div className="py-16 text-center text-xs font-bold text-[#64748B]">
            جارٍ تحميل خدمات ومعالم الوجهة من قاعدة البيانات...
          </div>
        ) : (
          <>
            <div className="relative h-44 w-full overflow-hidden rounded-2xl">
              <img
                src={resolveDestinationImage(dest.image_url)}
                alt={dest.name_ar}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D2447]/85 via-transparent to-transparent" />
              <button
                type="button"
                onClick={onClose}
                className="absolute left-3 top-3 flex size-8 items-center justify-center rounded-xl bg-white/90 text-xs font-black text-[#0D2447]"
              >
                ✕
              </button>
              <div className="absolute bottom-3 right-4 left-4 text-white">
                <span className="rounded-full bg-[#0099FF] px-2.5 py-0.5 text-[10px] font-black">
                  {dest.category_label_ar} • ★ {dest.rating}
                </span>
                <h2 className="mt-1 text-xl font-black">{dest.name_ar}</h2>
                <p className="text-xs text-white/90">{dest.description_ar}</p>
              </div>
            </div>

            {savedMsg && (
              <div className="mt-3 flex items-center justify-between rounded-xl border border-[#99F6E4] bg-[#E8FFFB] px-3.5 py-2 text-xs font-extrabold text-[#00806B]">
                <span>✓ {savedMsg}</span>
                <Link to="/my-trips" onClick={onClose} className="underline">
                  فتح رحلاتي ←
                </Link>
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Hotels */}
              <div className="rounded-2xl border border-[#DCEBFA] bg-[#F8FAFC] p-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black text-[#0099FF]">🏨 الفنادق ({hotels.length})</h3>
                  <Link to="/hotels" onClick={onClose} className="text-[10px] font-bold text-[#0077CC] underline">
                    حجز فندق
                  </Link>
                </div>
                <div className="mt-2 space-y-1.5">
                  {hotels.length === 0 ? (
                    <p className="text-[11px] text-[#64748B]">سيتم إضافة فنادق معتمدة قريباً في هذه المدينة.</p>
                  ) : (
                    hotels.map((h) => (
                      <div key={h.id} className="rounded-xl bg-white p-2 border border-[#DCEBFA] text-[11px]">
                        <div className="font-black text-[#0D2447]">{h.name_ar}</div>
                        <div className="text-[#64748B]">
                          {'★'.repeat(h.star_rating)} • يبدأ من {h.nightlyPriceEgp.toLocaleString('ar-EG')} ج.م/ليلة
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Restaurants */}
              <div className="rounded-2xl border border-[#DCEBFA] bg-[#F8FAFC] p-3.5">
                <h3 className="text-xs font-black text-[#CC6D00]">🍽️ المطاعم الراقية ({restaurants.length})</h3>
                <div className="mt-2 space-y-1.5">
                  {restaurants.length === 0 ? (
                    <p className="text-[11px] text-[#64748B]">لا توجد مطاعم مسجلة حالياً في هذه الوجهة.</p>
                  ) : (
                    restaurants.map((r) => (
                      <div key={r.id} className="rounded-xl bg-white p-2 border border-[#DCEBFA] text-[11px]">
                        <div className="font-black text-[#0D2447]">{r.name_ar}</div>
                        <div className="text-[#64748B]">{r.cuisine_ar} — {r.address_ar}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Guides */}
              <div className="rounded-2xl border border-[#DCEBFA] bg-[#F8FAFC] p-3.5">
                <h3 className="text-xs font-black text-[#00806B]">🧭 المرشدون السياحيون ({guides.length})</h3>
                <div className="mt-2 space-y-1.5">
                  {guides.length === 0 ? (
                    <p className="text-[11px] text-[#64748B]">يمكن حجز مرشد معتمد عبر مخطط الرحلات الذكي.</p>
                  ) : (
                    guides.map((g) => (
                      <div key={g.id} className="rounded-xl bg-white p-2 border border-[#DCEBFA] text-[11px]">
                        <div className="font-black text-[#0D2447]">{g.name_ar}</div>
                        <div className="text-[#64748B]">ترخيص: {g.license_reference}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Transport & Activities */}
              <div className="rounded-2xl border border-[#DCEBFA] bg-[#F8FAFC] p-3.5">
                <h3 className="text-xs font-black text-[#0D2447]">
                  🚘 النقل والأنشطة ({transportServices.length + activities.length})
                </h3>
                <div className="mt-2 space-y-1.5">
                  {transportServices.map((t) => (
                    <div key={t.id} className="rounded-xl bg-white p-2 border border-[#DCEBFA] text-[11px]">
                      <div className="font-black text-[#0D2447]">🚘 {t.name_ar}</div>
                      <div className="text-[#64748B]">
                        {t.seats} ركاب • {t.priceEgp.toLocaleString('ar-EG')} ج.م
                      </div>
                    </div>
                  ))}
                  {activities.map((a) => (
                    <div key={a.id} className="rounded-xl bg-white p-2 border border-[#DCEBFA] text-[11px]">
                      <div className="font-black text-[#0D2447]">⛵ {a.name_ar}</div>
                      <div className="text-[#64748B]">📍 {a.meeting_point_ar}</div>
                    </div>
                  ))}
                  {transportServices.length === 0 && activities.length === 0 && (
                    <p className="text-[11px] text-[#64748B]">خدمات الاستقبال والمشاوير متاحة عند الطلب.</p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#DCEBFA] pt-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="h-10 rounded-xl bg-gradient-to-l from-[#149EF7] to-[#0099FF] px-5 text-xs font-black text-white shadow-xs transition hover:-translate-y-0.5 disabled:opacity-60"
                >
                  {saving ? 'جارٍ الحفظ...' : '✨ إضافة الوجهة إلى خطط «رحلاتي»'}
                </button>
                <Link
                  to="/reels"
                  onClick={onClose}
                  className="inline-flex h-10 items-center rounded-xl border border-[#99F6E4] bg-[#E8FFFB] px-4 text-xs font-extrabold text-[#00806B]"
                >
                  🎬 شاهد ريلز التجارب
                </Link>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="h-10 rounded-xl border border-[#DCEBFA] px-4 text-xs font-bold text-[#475569]"
              >
                إغلاق
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
