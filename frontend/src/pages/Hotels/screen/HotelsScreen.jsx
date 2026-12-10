import { useEffect, useState } from 'react';
import hotelsBannerImg from '../../../assets/section4/hotels.webp';
import { useLanguage } from '../../../shared/context/LanguageContext';
import { hotelsApi } from '../api/hotelsApi';
import { myTripsApi } from '../../MyTrips/api/myTripsApi';
import { STAR_FILTER_OPTIONS } from '../models/hotelsModel';
import { HotelCard } from '../components/HotelCard';
import { HotelBookingModal } from '../components/HotelBookingModal';

export default function HotelsScreen() {
  const { isAr, dir } = useLanguage();
  const [hotels, setHotels] = useState([]);
  const [cities, setCities] = useState([]);
  const [city, setCity] = useState('all');
  const [minStars, setMinStars] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [bookingHotel, setBookingHotel] = useState(null);
  const [savedIds, setSavedIds] = useState(new Set());

  useEffect(() => {
    let active = true;
    myTripsApi
      .listFavorites()
      .then((favs) => {
        if (!active) return;
        setSavedIds(new Set(favs.filter((f) => f.item_type === 'hotel').map((f) => String(f.item_id))));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleToggleFavorite = async (hotel) => {
    const idStr = String(hotel.id);
    try {
      const res = await myTripsApi.toggleFavorite({
        itemType: 'hotel',
        itemId: idStr,
        titleAr: hotel.name_ar,
        cityAr: hotel.destination_name || 'مصر',
        subtitleAr: hotel.address_ar || '',
        priceEgp: hotel.startingPriceEgp || 7200,
        routePath: '/hotels',
      });
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (res?.saved) next.add(idStr);
        else next.delete(idStr);
        return next;
      });
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let active = true;
    hotelsApi
      .listHotels({ city, minStars, search })
      .then((data) => {
        if (!active) return;
        setHotels(data.hotels || []);
        if (data.cities?.length) setCities(data.cities);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [city, minStars, search]);

  return (
    <div
      dir={dir}
      className="min-h-screen bg-[#EEF5FC] text-[#0D2447] pt-24 pb-14 px-4 sm:px-6 font-['Cairo']"
    >
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Scenic Resort Banner */}
        <div className="relative overflow-hidden rounded-3xl border border-white/80 bg-white shadow-[0_12px_32px_rgba(13,36,71,0.06)] min-h-[168px]">
          <img src={hotelsBannerImg} alt="" className="absolute inset-0 h-full w-full object-cover object-center" />
          <div
            className={`absolute inset-0 ${
              isAr
                ? 'bg-gradient-to-l from-[#EAF4FD]/95 via-[#EAF4FD]/85 to-transparent'
                : 'bg-gradient-to-r from-[#EAF4FD]/95 via-[#EAF4FD]/85 to-transparent'
            }`}
          />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-5 py-6 sm:px-8">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BCE3FF] bg-white/95 px-3 py-0.5 text-[11px] font-black text-[#0077CC] shadow-2xs">
                <span>🏨</span>
                <span>{isAr ? 'الفنادق والمنتجعات المعتمدة' : 'Verified Hotels & Resorts'}</span>
              </span>
              <h1 className="mt-2 text-xl sm:text-2xl font-black text-[#0D2447]">
                {isAr ? 'اختر إقامتك الفاخرة واحجز غرفتك بضغطة واحدة' : 'Find Your Luxury Stay & Book Instantly'}
              </h1>
              <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#4A6B94]">
                {isAr
                  ? 'أفضل الفنادق والمنتجعات في مصر بتأكيد فوري وشفافية كاملة في الأسعار'
                  : 'Handpicked hotels & resorts across Egypt with instant confirmation'}
              </p>
            </div>
            <div className="rounded-2xl border border-white/80 bg-white/95 px-4 py-2.5 text-center shadow-xs">
              <div className="text-[11px] font-bold text-[#64748B]">{isAr ? 'الفنادق المتاحة' : 'Available Stays'}</div>
              <div className="text-lg font-black text-[#0099FF]">{hotels.length}</div>
            </div>
          </div>
        </div>

        {/* Clean Floating Search & Filter Bar */}
        <div className="rounded-3xl border border-[#E3EEF8] bg-white p-4 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? '🔍 ابحث باسم الفندق أو المدينة...' : '🔍 Search hotel or city...'}
              className="sm:col-span-5 h-10 rounded-full border border-[#DCEBFA] bg-[#F8FBFF] px-4 text-xs outline-none focus:border-[#0099FF] focus:bg-white"
            />
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="sm:col-span-4 h-10 rounded-full border border-[#DCEBFA] bg-[#F8FBFF] px-4 text-xs font-bold outline-none focus:border-[#0099FF] focus:bg-white"
            >
              <option value="all">{isAr ? 'جميع المدن والوجهات' : 'All Cities'}</option>
              {cities.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name_ar}
                </option>
              ))}
            </select>
            <select
              value={minStars}
              onChange={(e) => setMinStars(Number(e.target.value))}
              className="sm:col-span-3 h-10 rounded-full border border-[#DCEBFA] bg-[#F8FBFF] px-4 text-xs font-bold outline-none focus:border-[#0099FF] focus:bg-white"
            >
              {STAR_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Hotels Grid */}
        {loading ? (
          <div className="rounded-3xl border border-[#E3EEF8] bg-white py-16 text-center text-xs font-bold text-[#64748B]">
            {isAr ? 'جارٍ تحميل الفنادق المتاحة...' : 'Loading hotels...'}
          </div>
        ) : hotels.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#DCEBFA] bg-white py-16 text-center space-y-2">
            <div className="text-3xl">🏨</div>
            <p className="text-xs font-bold text-[#64748B]">
              {isAr ? 'لا توجد فنادق متاحة مطابقة لخيارات البحث الحالية.' : 'No matching hotels found.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {hotels.map((hotel) => (
              <HotelCard
                key={hotel.id}
                hotel={hotel}
                isSaved={savedIds.has(String(hotel.id))}
                onToggleSave={handleToggleFavorite}
                onBook={(h) => setBookingHotel(h)}
              />
            ))}
          </div>
        )}
      </div>

      {bookingHotel && (
        <HotelBookingModal
          hotel={bookingHotel}
          onClose={() => setBookingHotel(null)}
          onConfirmBooking={(payload) => hotelsApi.bookHotel(payload)}
        />
      )}
    </div>
  );
}
