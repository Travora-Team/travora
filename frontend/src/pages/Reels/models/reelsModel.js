import pyramidsImg from '../../../assets/section3/pyramids.webp';
import sharmImg from '../../../assets/section2/sharm.webp';
import luxorImg from '../../../assets/section2/luxor.webp';
import nileDinnerImg from '../../../assets/section3/nile-dinner.webp';
import khanImg from '../../../assets/section3/khan-el-khalili.webp';
import museumImg from '../../../assets/section3/egyptian-museum.webp';
import hotelsImg from '../../../assets/section4/hotels.webp';
import nileImg from '../../../assets/section3/nile.webp';
import cairoImg from '../../../assets/section2/cairo.webp';
import gizaImg from '../../../assets/section2/giza.webp';
import experiencesImg from '../../../assets/section4/experiences.webp';

export const REEL_MEDIA_MAP = {
  pyramids: pyramidsImg,
  sharm: sharmImg,
  luxor: luxorImg,
  'nile-dinner': nileDinnerImg,
  'khan-el-khalili': khanImg,
  'egyptian-museum': museumImg,
  hotels: hotelsImg,
  nile: nileImg,
  cairo: cairoImg,
  giza: gizaImg,
  experiences: experiencesImg,
};

export function resolveReelMedia(mediaKey) {
  return REEL_MEDIA_MAP[mediaKey] || pyramidsImg;
}

export const REEL_CITY_OPTIONS = [
  { slug: 'cairo', nameAr: 'القاهرة' },
  { slug: 'giza', nameAr: 'الجيزة' },
  { slug: 'luxor', nameAr: 'الأقصر' },
  { slug: 'sharm-el-sheikh', nameAr: 'شرم الشيخ' },
  { slug: 'aswan', nameAr: 'أسوان' },
  { slug: 'el-gouna', nameAr: 'الجونة' },
];

export const REEL_CATEGORY_OPTIONS = [
  'آثار وحضارة',
  'بحر وغوص',
  'فخامة وضيافة',
  'تراث وثقافة',
  'نيل واستجمام',
];

export const REEL_VISUAL_PRESETS = [
  { key: 'pyramids', label: 'أهرامات الجيزة' },
  { key: 'sharm', label: 'شاطئ شرم الشيخ' },
  { key: 'luxor', label: 'معابد الأقصر' },
  { key: 'nile-dinner', label: 'عشاء على النيل' },
  { key: 'khan-el-khalili', label: 'خان الخليلي' },
  { key: 'egyptian-museum', label: 'المتحف المصري' },
  { key: 'hotels', label: 'فنادق ومنتجعات 5 نجوم' },
  { key: 'nile', label: 'نيل أسوان والنوبة' },
];
