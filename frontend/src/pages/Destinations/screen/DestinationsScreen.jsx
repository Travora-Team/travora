import { useEffect, useState } from 'react';
import pyramidsBannerImg from '../../../assets/section3/pyramids.webp';
import { useLanguage } from '../../../shared/context/LanguageContext';
import { destinationsApi } from '../api/destinationsApi';
import { DESTINATION_CATEGORY_FILTERS } from '../models/destinationsModel';
import { DestinationCard } from '../components/DestinationCard';
import { DestinationDetailsModal } from '../components/DestinationDetailsModal';

export default function DestinationsScreen() {
  const { isAr, dir } = useLanguage();
  const [destinations, setDestinations] = useState([]);
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalLoading, setModalLoading] = useState(false);
  const [selectedDetails, setSelectedDetails] = useState(null);

  useEffect(() => {
    let active = true;
    destinationsApi
      .listDestinations({ category, search })
      .then((data) => {
        if (active) setDestinations(data.destinations || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category, search]);

  const handleExplore = async (slug) => {
    setModalLoading(true);
    setSelectedDetails(null);
    try {
      const data = await destinationsApi.getDestinationDetails(slug);
      setSelectedDetails(data);
    } catch {
      // ignore
    } finally {
      setModalLoading(false);
    }
  };

  return (
    <div
      dir={dir}
      className="min-h-screen bg-[#EEF5FC] text-[#0D2447] pt-24 pb-14 px-4 sm:px-6 font-['Cairo']"
    >
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Scenic Pyramids Banner */}
        <div className="relative overflow-hidden rounded-3xl border border-white/80 bg-white shadow-[0_12px_32px_rgba(13,36,71,0.06)] min-h-[168px]">
          <img src={pyramidsBannerImg} alt="" className="absolute inset-0 h-full w-full object-cover object-center" />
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
                <span>🗺️</span>
                <span>{isAr ? 'استكشف أجمل وجهات مصر' : 'Explore Egypt’s Top Destinations'}</span>
              </span>
              <h1 className="mt-2 text-xl sm:text-2xl font-black text-[#0D2447]">
                {isAr ? 'الوجهات السياحية والتجارب المتكاملة' : 'Destinations & Curated Experiences'}
              </h1>
              <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#4A6B94]">
                {isAr
                  ? 'اختر وجهتك القادمة وتعرّف على الفنادق والمطاعم والمرشدين وخدمات النقل المتاحة بها'
                  : 'Pick your next destination and discover verified stays, dining, guides, and transfers'}
              </p>
            </div>
            <div className="rounded-2xl border border-white/80 bg-white/95 px-4 py-2.5 text-center shadow-xs">
              <div className="text-[11px] font-bold text-[#64748B]">{isAr ? 'الوجهات المتاحة' : 'Destinations'}</div>
              <div className="text-lg font-black text-[#0099FF]">{destinations.length}</div>
            </div>
          </div>
        </div>

        {/* Category Pills + Search */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#E3EEF8] bg-white p-4 shadow-[0_8px_24px_rgba(13,36,71,0.04)]">
          <div className="flex flex-wrap gap-1.5">
            {DESTINATION_CATEGORY_FILTERS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`rounded-full px-3.5 py-2 text-xs font-extrabold transition cursor-pointer ${
                  category === cat.id
                    ? 'bg-gradient-to-l from-[#00C4FF] to-[#007BFF] text-white shadow-2xs'
                    : 'bg-[#EEF5FC] text-[#475569] hover:text-[#0099FF]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isAr ? '🔍 ابحث عن مدينة أو وجهة...' : '🔍 Search city...'}
            className="h-10 w-full sm:w-64 rounded-full border border-[#DCEBFA] bg-[#F8FBFF] px-4 text-xs outline-none focus:border-[#0099FF] focus:bg-white"
          />
        </div>

        {/* Destinations Grid */}
        {loading ? (
          <div className="rounded-3xl border border-[#E3EEF8] bg-white py-16 text-center text-xs font-bold text-[#64748B]">
            {isAr ? 'جارٍ تحميل الوجهات السياحية...' : 'Loading destinations...'}
          </div>
        ) : destinations.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#DCEBFA] bg-white py-16 text-center space-y-2">
            <div className="text-3xl">🗺️</div>
            <p className="text-xs font-bold text-[#64748B]">
              {isAr ? 'لا توجد وجهات متاحة مطابقة لبحثك حالياً.' : 'No matching destinations found.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {destinations.map((dest) => (
              <DestinationCard
                key={dest.id}
                destination={dest}
                onExplore={handleExplore}
              />
            ))}
          </div>
        )}
      </div>

      {(selectedDetails || modalLoading) && (
        <DestinationDetailsModal
          details={selectedDetails}
          loading={modalLoading}
          onClose={() => {
            setSelectedDetails(null);
            setModalLoading(false);
          }}
          onSavePlan={(dest) => destinationsApi.saveQuickDestinationPlan(dest, 3)}
        />
      )}
    </div>
  );
}
