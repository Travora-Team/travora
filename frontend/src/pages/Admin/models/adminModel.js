export const WORKSPACE_GROUPS = [
  {
    groupLabel: 'القيادة والتحليلات',
    groupLabelEn: 'Command & Analytics',
    items: [
      {
        id: 'overview',
        label: 'نظرة عامة',
        labelEn: 'Overview',
        icon: 'overview',
        pageTitle: 'إدارة Travora',
        pageTitleEn: 'Travora Command Center',
        pageSubtitle: 'مركز القيادة الموحد لمتابعة المنصة والشركاء والعمليات',
        pageSubtitleEn: 'Unified operations center for platform, partners & bookings',
      },
      {
        id: 'reports',
        label: 'تقارير المنصة',
        labelEn: 'Analytics & Reports',
        icon: 'reports',
        pageTitle: 'تقارير المنصة والأداء',
        pageTitleEn: 'Platform Reports & Performance',
        pageSubtitle: 'تحليل الإيرادات والقطاعات السياحية ومؤشرات النمو',
        pageSubtitleEn: 'Revenue breakdown, tourism sectors & growth KPIs',
      },
      {
        id: 'catalog',
        label: 'المحتوى والخدمات',
        labelEn: 'Catalog & Destinations',
        icon: 'catalog',
        pageTitle: 'المحتوى والخدمات',
        pageTitleEn: 'Content & Services Catalog',
        pageSubtitle: 'إدارة قسم "اكتشف أشهر الوجهات" وكتالوج الخدمات المنشورة',
        pageSubtitleEn: 'Manage featured destinations and published tourism services',
      },
    ],
  },
  {
    groupLabel: 'الشركاء والعمليات',
    groupLabelEn: 'Partners & Operations',
    items: [
      {
        id: 'providers',
        label: 'مقدمو الخدمات',
        labelEn: 'Service Providers',
        icon: 'providers',
        pageTitle: 'الشركاء ومقدمو الخدمات',
        pageTitleEn: 'Verified Service Providers',
        pageSubtitle: 'إدارة الكيانات السياحية المعتمدة وحالات التشغيل',
        pageSubtitleEn: 'Manage active hospitality, dining, guide & transport partners',
      },
      {
        id: 'applications',
        label: 'طلبات الشركاء',
        labelEn: 'Partner Applications',
        icon: 'applications',
        pageTitle: 'طلبات انضمام الشركاء',
        pageTitleEn: 'Partner Verification Queue',
        pageSubtitle: 'فحص السجل التجاري وتراخيص السياحة واعتماد الشركاء',
        pageSubtitleEn: 'Review licenses, approve partners, or reject with reason',
      },
      {
        id: 'users',
        label: 'المستخدمون',
        labelEn: 'Users & Roles',
        icon: 'users',
        pageTitle: 'المستخدمون والصلاحيات',
        pageTitleEn: 'Users & Permissions',
        pageSubtitle: 'إدارة حسابات المسافرين والشركاء ومديري النظام',
        pageSubtitleEn: 'Manage travelers, partner owners, and platform admins',
      },
      {
        id: 'bookings',
        label: 'الحجوزات',
        labelEn: 'Bookings',
        icon: 'bookings',
        pageTitle: 'الحجوزات والعمليات',
        pageTitleEn: 'Bookings & Reservations',
        pageSubtitle: 'متابعة الحجوزات الفورية عبر القطاعات الـ 6',
        pageSubtitleEn: 'Track live reservations across all tourism sectors',
      },
      {
        id: 'disputes',
        label: 'النزاعات والدعم',
        labelEn: 'Disputes & Support',
        icon: 'disputes',
        pageTitle: 'النزاعات وتذاكر الدعم',
        pageTitleEn: 'Disputes & Support Tickets',
        pageSubtitle: 'معالجة شكاوى المسافرين والرد الفوري حسب الأولوية',
        pageSubtitleEn: 'Resolve traveler tickets and escalations by priority',
      },
    ],
  },
  {
    groupLabel: 'المالية والحوكمة',
    groupLabelEn: 'Finance & Governance',
    items: [
      {
        id: 'commissions',
        label: 'قواعد العمولات',
        labelEn: 'Commission Rules',
        icon: 'commissions',
        pageTitle: 'العمولات والتسعير',
        pageTitleEn: 'Commissions & Pricing',
        pageSubtitle: 'ضبط نسب عمولة المنصة لكل قطاع سياحي',
        pageSubtitleEn: 'Configure platform commission rates per sector',
      },
      {
        id: 'settlements',
        label: 'التسويات المالية',
        labelEn: 'Settlements',
        icon: 'settlements',
        pageTitle: 'التسويات المالية',
        pageTitleEn: 'Financial Settlements',
        pageSubtitle: 'مراجعة واعتماد مستحقات الشركاء الدورية',
        pageSubtitleEn: 'Review and approve periodic partner payouts',
      },
      {
        id: 'payouts',
        label: 'التحويلات البنكية',
        labelEn: 'Bank Payouts',
        icon: 'payouts',
        pageTitle: 'التحويلات البنكية (Payouts)',
        pageTitleEn: 'Bank Payouts',
        pageSubtitle: 'إصدار وتأكيد أوامر الصرف البنكي للشركاء',
        pageSubtitleEn: 'Disburse and track partner bank transfers',
      },
      {
        id: 'audit',
        label: 'سجل التدقيق',
        labelEn: 'Audit Log',
        icon: 'audit',
        pageTitle: 'سجل التدقيق الأمني',
        pageTitleEn: 'Security Audit Trail',
        pageSubtitle: 'توثيق غير قابل للتعديل لكافة العمليات الإدارية والمالية',
        pageSubtitleEn: 'Immutable log of all administrative and financial actions',
      },
      {
        id: 'settings',
        label: 'إعدادات المنصة',
        labelEn: 'Platform Settings',
        icon: 'settings',
        pageTitle: 'إعدادات المنصة',
        pageTitleEn: 'Platform Settings',
        pageSubtitle: 'إدارة العملات، الدول، الأسئلة الشائعة، وبوابات الإشعارات',
        pageSubtitleEn: 'Configure currencies, countries, FAQs & notifications',
      },
    ],
  },
];

export const WORKSPACE_LINKS = WORKSPACE_GROUPS.flatMap((g) => g.items);

export const INITIAL_PROVIDER_FORM = {
  publicNameAr: '',
  publicNameEn: '',
  legalName: '',
  organizationKind: 'business',
  category: 'hotel',
  supportEmail: '',
  supportPhone: '+2010',
};

export const INITIAL_DESTINATION_FORM = {
  nameAr: '',
  nameEn: '',
  countryLabelAr: 'مصر',
  tagsAr: 'ثقافة • تاريخ • سياحة',
  descriptionAr: '',
  categoryLabelAr: 'معالم',
  visitorsText: '+12K',
  rating: '4.8',
  ctaLabelAr: 'استكشف الآن',
  imageUrl: 'cairo',
  displayOrder: 5,
  isFeatured: true,
  status: 'active',
  kind: 'city',
};

export function getNavBadge(id, kpis = {}, destinationsCount = 0) {
  switch (id) {
    case 'applications':
      return kpis.pending_applications ? { text: kpis.pending_applications, tone: 'orange' } : null;
    case 'disputes':
      return kpis.open_disputes ? { text: kpis.open_disputes, tone: 'rose' } : null;
    case 'catalog':
      return destinationsCount ? { text: destinationsCount, tone: 'blue' } : null;
    case 'providers':
      return kpis.total_providers ? { text: kpis.total_providers, tone: 'teal' } : null;
    case 'bookings':
      return kpis.total_bookings ? { text: kpis.total_bookings, tone: 'blue' } : null;
    default:
      return null;
  }
}

export function buildCatalogTabsMeta(catalog, allDestinationsCount, featuredCount) {
  return [
    {
      id: 'destinations',
      label: 'أشهر الوجهات (الرئيسية)',
      count: allDestinationsCount,
      sub: `${featuredCount} بالرئيسية`,
      tone: 'from-[#0099FF] to-[#00C8A8]',
    },
    {
      id: 'hotels',
      label: 'الفنادق والمنتجعات',
      count: catalog?.hotels?.length || 0,
      sub: 'فئة 5 نجوم',
      tone: 'from-[#0099FF] to-[#38BDF8]',
    },
    {
      id: 'activities',
      label: 'الأنشطة والتجارب',
      count: catalog?.activities?.length || 0,
      sub: 'رحلات بحرية وثقافية',
      tone: 'from-[#00C8A8] to-[#14B8A6]',
    },
    {
      id: 'transport',
      label: 'النقل الفاخر VIP',
      count: catalog?.transportServices?.length || 0,
      sub: 'ليموزين ومطارات',
      tone: 'from-[#2563EB] to-[#60A5FA]',
    },
    {
      id: 'restaurants',
      label: 'المطاعم الراقية',
      count: catalog?.restaurants?.length || 0,
      sub: 'Fine Dining',
      tone: 'from-[#FF8A00] to-[#FBBF24]',
    },
    {
      id: 'guides',
      label: 'المرشدون السياحيون',
      count: catalog?.guides?.length || 0,
      sub: 'مرخصون دولياً',
      tone: 'from-[#0D9488] to-[#2DD4BF]',
    },
  ];
}
