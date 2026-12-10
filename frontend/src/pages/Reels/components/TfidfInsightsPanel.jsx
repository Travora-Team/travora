import { resolveReelMedia } from '../models/reelsModel';

export function TfidfInsightsPanel({
  inferredProfile,
  rankedRecommendations = [],
  activeReelId,
  onSelectReel,
}) {
  const profile = inferredProfile || {};
  const signals = profile.signals || { watches: 0, likes: 0, saves: 0, plans: 0 };
  const topTerms = profile.topTerms || [];
  const categories = profile.categories || [];

  return (
    <aside className="flex flex-col gap-3">
      {/* Live Cold-Start Elimination Card */}
      <div className="rounded-3xl border border-[#DCEBFA] bg-white p-4 shadow-[0_12px_32px_rgba(0,153,255,0.06)]">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#BCE3FF] bg-[#EEF8FF] px-3 py-1 text-[11px] font-extrabold text-[#0077CC]">
            <span className="size-1.5 rounded-full bg-[#0099FF] animate-ping" />
            <span>محرك الترشيح الفوري (TF-IDF Cosine Similarity)</span>
          </div>
          <span className="rounded-full bg-[#E8FFFB] border border-[#99F6E4] px-2 py-0.5 text-[10px] font-extrabold text-[#00806B]">
            بدون استبيان ✓
          </span>
        </div>

        <h2 className="mt-2.5 text-sm font-black text-[#0D2447]">
          {profile.personaTitle || 'استنتاج تفضيلات المسافر تلقائياً أثناء التصفح'}
        </h2>
        <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
          بدلاً من مطالبتك بملء استبيان طويل، يحلل النظام المقاطع التي تشاهدها أو تحفظها ويحول سماتها
          النصية إلى متجه تفضيلات <span className="font-mono font-bold text-[#0077CC]">TF-IDF</span>{' '}
          لترشيح الأماكن والخطط الأكثر تشابهاً مع ذوقك فوراً.
        </p>

        {/* Implicit Signal Counters */}
        <div className="mt-3 grid grid-cols-4 gap-1.5 text-center">
          <div className="rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] p-2">
            <div className="text-sm font-black text-[#0D2447]">{signals.watches}</div>
            <div className="text-[10px] font-bold text-[#64748B]">مشاهدة</div>
          </div>
          <div className="rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] p-2">
            <div className="text-sm font-black text-rose-500">{signals.likes}</div>
            <div className="text-[10px] font-bold text-[#64748B]">إعجاب</div>
          </div>
          <div className="rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] p-2">
            <div className="text-sm font-black text-[#00806B]">{signals.saves}</div>
            <div className="text-[10px] font-bold text-[#64748B]">حفظ (×3)</div>
          </div>
          <div className="rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] p-2">
            <div className="text-sm font-black text-[#0099FF]">{signals.plans}</div>
            <div className="text-[10px] font-bold text-[#64748B]">خطة (×3.5)</div>
          </div>
        </div>

        {/* Extracted TF-IDF Feature Vector Terms */}
        {topTerms.length > 0 && (
          <div className="mt-3">
            <div className="mb-1.5 text-[11px] font-black text-[#0D2447]">
              متجه السمات النصية المستنتج لك (Top TF-IDF Terms):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {topTerms.map((item) => (
                <span
                  key={item.term}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#BCE3FF] bg-[#EEF8FF] px-2 py-0.5 text-[10px] font-extrabold text-[#0077CC]"
                >
                  <span>#{item.term}</span>
                  <span dir="ltr" className="font-mono text-[9px] text-[#0099FF]">
                    {item.weight}
                  </span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Category Affinity Bars */}
        {categories.length > 0 && (
          <div className="mt-3 space-y-1.5">
            <div className="text-[11px] font-black text-[#0D2447]">
              درجة التطابق مع الاهتمامات السياحية:
            </div>
            {categories.map((cat) => (
              <div key={cat.category}>
                <div className="flex items-center justify-between text-[10px] font-bold">
                  <span className="text-[#0D2447]">{cat.category}</span>
                  <span className="font-mono text-[#0099FF]">{cat.affinityPercent}%</span>
                </div>
                <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EEF4FA]">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-[#00C8A8] to-[#0099FF] transition-all duration-500"
                    style={{ width: `${cat.affinityPercent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Live Cosine-Similarity Ranked Next Reels */}
      <div className="rounded-3xl border border-[#DCEBFA] bg-white p-4 shadow-[0_12px_32px_rgba(0,153,255,0.06)]">
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-xs font-black text-[#0D2447]">
            🎯 ترشيحات فورية حسب تشابه جيب التمام (Cosine Similarity)
          </h3>
          <span className="text-[10px] font-bold text-[#64748B]">اضغط للانتقال</span>
        </div>

        <div className="space-y-2">
          {rankedRecommendations.map((rec) => {
            const active = rec.id === activeReelId;
            return (
              <button
                key={rec.id}
                type="button"
                onClick={() => onSelectReel(rec.id)}
                className={`flex w-full items-center gap-2.5 rounded-2xl border p-2 text-right transition ${
                  active
                    ? 'border-[#0099FF] bg-[#EEF8FF]'
                    : 'border-[#DCEBFA] bg-[#F8FAFC] hover:bg-[#EEF8FF]/60'
                }`}
              >
                <img
                  src={resolveReelMedia(rec.media_key)}
                  alt={rec.place_name_ar}
                  className="size-12 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-black text-[#0D2447]">
                    {rec.place_name_ar}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-[#64748B]">
                    <span>📍 {rec.city_name_ar}</span>
                    <span>•</span>
                    <span>{rec.category_ar}</span>
                  </div>
                </div>
                <div className="shrink-0 text-left">
                  <div className="rounded-lg bg-[#E8FFFB] border border-[#99F6E4] px-2 py-0.5 text-[10px] font-black text-[#00806B]">
                    {rec.matchPercent}%
                  </div>
                  <div dir="ltr" className="mt-0.5 font-mono text-[9px] text-[#64748B]">
                    cos={rec.similarityScore}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
