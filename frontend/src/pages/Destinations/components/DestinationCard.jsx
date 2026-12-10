import { resolveDestinationImage } from '../models/destinationsModel';

export function DestinationCard({ destination, onExplore }) {
  const imageSrc = resolveDestinationImage(destination.image_url);

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-[#DCEBFA] bg-white shadow-[0_12px_32px_rgba(0,153,255,0.06)] transition hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(0,153,255,0.12)]">
      <div className="relative h-52 w-full overflow-hidden">
        <img
          src={imageSrc}
          alt={destination.name_ar}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D2447]/80 via-[#0D2447]/15 to-transparent" />

        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-black text-[#0077CC] shadow-xs">
            {destination.category_label_ar}
          </span>
          <span className="rounded-full bg-black/50 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-xs">
            {destination.visitors_text} زائر
          </span>
        </div>

        <div className="absolute left-3 top-3 rounded-full bg-[#FF8A00] px-2.5 py-1 text-[10px] font-black text-white shadow-xs">
          ★ {Number(destination.rating || 4.8).toFixed(1)}
        </div>

        <div className="absolute bottom-3 right-3 left-3 text-white">
          <h2 className="text-lg font-black drop-shadow">{destination.name_ar}</h2>
          <p className="text-[11px] font-semibold text-white/85">{destination.tags_ar}</p>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="line-clamp-2 text-xs leading-relaxed text-[#64748B]">
          {destination.description_ar}
        </p>

        {/* Live PostgreSQL Service Counters */}
        <div className="mt-3 grid grid-cols-4 gap-1.5 text-center">
          <div className="rounded-xl bg-[#F8FAFC] border border-[#DCEBFA] py-1.5">
            <div className="text-xs font-black text-[#0099FF]">{destination.hotels_count}</div>
            <div className="text-[9px] font-bold text-[#64748B]">فنادق</div>
          </div>
          <div className="rounded-xl bg-[#F8FAFC] border border-[#DCEBFA] py-1.5">
            <div className="text-xs font-black text-[#CC6D00]">{destination.restaurants_count}</div>
            <div className="text-[9px] font-bold text-[#64748B]">مطاعم</div>
          </div>
          <div className="rounded-xl bg-[#F8FAFC] border border-[#DCEBFA] py-1.5">
            <div className="text-xs font-black text-[#00806B]">{destination.guides_count}</div>
            <div className="text-[9px] font-bold text-[#64748B]">مرشدون</div>
          </div>
          <div className="rounded-xl bg-[#F8FAFC] border border-[#DCEBFA] py-1.5">
            <div className="text-xs font-black text-[#0D2447]">
              {destination.transport_count + destination.activities_count}
            </div>
            <div className="text-[9px] font-bold text-[#64748B]">نقل وأنشطة</div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onExplore(destination.slug)}
          className="mt-4 flex h-10 w-full items-center justify-center rounded-xl bg-gradient-to-l from-[#149EF7] to-[#0099FF] text-xs font-black text-white shadow-xs transition hover:-translate-y-0.5"
        >
          استكشاف خدمات ومعالم {destination.name_ar} ←
        </button>
      </div>
    </article>
  );
}
