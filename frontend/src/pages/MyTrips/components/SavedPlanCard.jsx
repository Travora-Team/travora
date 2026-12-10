export function SavedPlanCard({ plan, onDelete, busyId }) {
  const details = plan.plan_json || {};
  const itineraryDays = Array.isArray(details.itineraryDays) ? details.itineraryDays : [];

  return (
    <div className="rounded-2xl border border-[#DCEBFA] bg-[#F8FAFC] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-[#EEF8FF] border border-[#BCE3FF] px-2.5 py-0.5 text-[10px] font-extrabold text-[#0077CC]">
              📍 {plan.city_name_ar} • {plan.days} أيام
            </span>
            <span className="rounded-full bg-[#E8FFFB] border border-[#99F6E4] px-2.5 py-0.5 text-[10px] font-extrabold text-[#00806B]">
              {plan.source_type === 'reel_tfidf'
                ? '⚡ مبنية من ريل (TF-IDF)'
                : plan.source_type === 'destination_explorer'
                  ? '🗺️ من مستكشف الوجهات'
                  : '✨ خطة مخصصة'}
            </span>
          </div>
          <h3 className="mt-1.5 text-sm font-black text-[#0D2447]">{plan.title_ar}</h3>
        </div>

        <div className="flex items-center gap-2">
          {Number(plan.total_estimated_egp) > 0 && (
            <span className="rounded-xl bg-white border border-[#DCEBFA] px-2.5 py-1 text-xs font-black text-[#0099FF]">
              {Number(plan.total_estimated_egp).toLocaleString('ar-EG')} ج.م
            </span>
          )}
          <button
            type="button"
            disabled={busyId === plan.id}
            onClick={() => onDelete(plan.id)}
            className="h-8 rounded-xl border border-red-200 bg-red-50 px-2.5 text-[11px] font-extrabold text-red-600 hover:bg-red-100"
          >
            حذف
          </button>
        </div>
      </div>

      {itineraryDays.length > 0 && (
        <div className="mt-3 space-y-1.5">
          {itineraryDays.slice(0, 2).map((d) => (
            <div key={d.dayNumber} className="rounded-xl bg-white border border-[#DCEBFA] p-2.5 text-[11px]">
              <div className="font-black text-[#0099FF]">{d.titleAr}</div>
              <div className="mt-0.5 text-[#64748B]">
                {(d.slots || []).map((s) => s.title).join(' • ')}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
