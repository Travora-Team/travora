import { resolveDestinationImage } from '../../../shared/api/adminApi';

export { resolveDestinationImage };

export const DESTINATION_CATEGORY_FILTERS = [
  { id: 'all', label: 'جميع الوجهات' },
  { id: 'معالم', label: '🏛️ معالم وتاريخ' },
  { id: 'منتجعات', label: '🏖️ منتجعات وبحر' },
  { id: 'طبيعة', label: '🌴 طبيعة وواحات' },
];
