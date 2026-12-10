import hotelsImg from '../../../assets/section4/hotels.webp';
import cairoImg from '../../../assets/section2/cairo.webp';
import luxorImg from '../../../assets/section2/luxor.webp';
import sharmImg from '../../../assets/section2/sharm.webp';
import gizaImg from '../../../assets/section2/giza.webp';

export const HOTEL_IMAGE_BY_CITY = {
  cairo: hotelsImg,
  luxor: luxorImg,
  'sharm-el-sheikh': sharmImg,
  'el-gouna': sharmImg,
  giza: gizaImg,
  aswan: luxorImg,
};

export function resolveHotelImage(citySlug) {
  return HOTEL_IMAGE_BY_CITY[citySlug] || cairoImg;
}

export const STAR_FILTER_OPTIONS = [
  { value: 0, label: 'جميع التصنيفات' },
  { value: 5, label: '★★★★★ 5 نجوم فقط' },
  { value: 4, label: '★★★★ 4 نجوم فأكثر' },
];
