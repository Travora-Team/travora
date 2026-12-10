import { resolveHotelImage } from '../models/hotelsModel';

export function HotelCard({ hotel, onBook, isSaved = false, onToggleSave }) {
  const imageSrc = resolveHotelImage(hotel.destination_slug);
  const rooms = hotel.rooms || [];

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-[#DCEBFA] bg-white shadow-[0_12px_32px_rgba(0,153,255,0.06)] transition hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(0,153,255,0.12)]">
      {/* Image Header */}
      <div className="relative h-48 w-full overflow-hidden">
        <img
          src={imageSrc}
          alt={hotel.name_ar}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D2447]/70 via-transparent to-transparent" />

        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-black text-[#0D2447] shadow-xs">
            📍 {hotel.destination_name}
          </span>
          <span className="rounded-full bg-[#FF8A00] px-2.5 py-1 text-[10px] font-black text-white shadow-xs">
            {'★'.repeat(hotel.star_rating || 5)}
          </span>
        </div>

        {onToggleSave && (
          <button
            type="button"
            onClick={() => onToggleSave(hotel)}
            aria-label={isSaved ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
            className={`absolute left-3 top-3 flex size-9 items-center justify-center rounded-full backdrop-blur-md shadow-xs transition hover:scale-110 cursor-pointer ${
              isSaved ? 'bg-rose-500 text-white' : 'bg-white/90 text-slate-600 hover:text-rose-500'
            }`}
          >
            {isSaved ? '♥' : '♡'}
          </button>
        )}

        <div className="absolute bottom-3 right-3 left-3 flex items-end justify-between text-white">
          <div className="min-w-0">
            <h2 className="truncate text-base font-black drop-shadow">{hotel.name_ar}</h2>
            <p className="truncate text-[11px] text-white/85">{hotel.address_ar}</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        <p className="line-clamp-2 text-xs leading-relaxed text-[#64748B]">
          {hotel.description_ar}
        </p>

        {/* Available Room Types Preview */}
        {rooms.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {rooms.slice(0, 2).map((rt) => (
              <div
                key={rt.id}
                className="flex items-center justify-between rounded-xl border border-[#DCEBFA] bg-[#F8FAFC] px-3 py-1.5 text-[11px]"
              >
                <span className="truncate font-bold text-[#0D2447]">🛏️ {rt.name_ar}</span>
                <span className="shrink-0 font-black text-[#0099FF]">
                  {Number(rt.nightly_price_egp).toLocaleString('ar-EG')} ج.م/ليلة
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-auto pt-4 flex items-center justify-between gap-2 border-t border-[#EEF4FA]">
          <div>
            <div className="text-[10px] font-bold text-[#64748B]">يبدأ من / الليلة</div>
            <div className="text-base font-black text-[#0099FF]">
              {Number(hotel.startingPriceEgp || 7200).toLocaleString('ar-EG')}{' '}
              <span className="text-xs font-bold text-[#0D2447]">ج.م</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onBook(hotel)}
            className="h-10 rounded-xl bg-gradient-to-l from-[#149EF7] to-[#0099FF] px-4 text-xs font-black text-white shadow-[0_6px_16px_rgba(0,153,255,0.25)] transition hover:-translate-y-0.5"
          >
            احجز غرفتك الآن ←
          </button>
        </div>
      </div>
    </article>
  );
}
