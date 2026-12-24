import type {Orash, Partner, PriceItem, SavedEstimation} from '../types';
import {generateId} from './calculations';

export function buildSampleDataset(): {
  workshops: Orash[];
  partners: Partner[];
  priceCatalog: PriceItem[];
  estimations: SavedEstimation[];
} {
  const catalog: PriceItem[] = [
    {
      id: generateId(),
      name: 'صباغة مائية داخلية (طبقتين)',
      unit: 'م²',
      unitPrice: 45,
      category: 'صباغة',
    },
    {
      id: generateId(),
      name: 'تركيب الجبس العادي مع الكورنيش',
      unit: 'م²',
      unitPrice: 120,
      category: 'جبس وديكور',
    },
    {
      id: generateId(),
      name: 'تبليط الأرضيات (زليج كومباكتو)',
      unit: 'م²',
      unitPrice: 150,
      category: 'تبليط',
    },
    {
      id: generateId(),
      name: 'أشغال الكهرباء والإنارة المدمجة',
      unit: 'مقطوعية',
      unitPrice: 4500,
      category: 'كهرباء',
    },
    {
      id: generateId(),
      name: 'تهيئة المطبخ بالرخام والخشب',
      unit: 'متر طولي',
      unitPrice: 2800,
      category: 'نجارة ورخام',
    },
    {
      id: generateId(),
      name: 'يوم عمل معلم متخصص',
      unit: 'يوم عمل',
      unitPrice: 250,
      category: 'يد عاملة',
    },
  ];

  const workshops: Orash[] = [
    {
      id: generateId(),
      name: 'تشطيب شقة حي الرياض',
      client: 'السيد كريم بنعلي',
      startDate: '2026-10-05',
      endDate: '2026-11-20',
      price: 68000,
      status: 'مكتمل',
      notes: 'صباغة وجبس وإنارة مدمجة لشقة من 110 م².',
      createdAt: '2026-10-05T09:00:00.000Z',
      expenses: [
        {
          id: generateId(),
          description: 'ألواح الجبس والإكسسوارات',
          category: 'مواد أولية',
          amount: 14500,
          date: '2026-10-08',
        },
        {
          id: generateId(),
          description: 'الصباغة ومواد التحضير',
          category: 'مواد أولية',
          amount: 8200,
          date: '2026-10-22',
        },
        {
          id: generateId(),
          description: 'أجرة العمال والمعلمين',
          category: 'يد عاملة',
          amount: 19000,
          date: '2026-11-15',
        },
        {
          id: generateId(),
          description: 'نقل المواد ورفع الأنقاض',
          category: 'نقل وتوصيل',
          amount: 2100,
          date: '2026-11-18',
        },
      ],
    },
    {
      id: generateId(),
      name: 'تأهيل واجهة محل تجاري',
      client: 'مؤسسة النور للتجهيز',
      startDate: '2026-12-01',
      endDate: '2027-01-10',
      price: 42000,
      status: 'قيد التنفيذ',
      notes: 'إعادة تهيئة الواجهة الداخلية والخارجية مع إضاءة حديثة.',
      createdAt: '2026-12-01T10:00:00.000Z',
      expenses: [
        {
          id: generateId(),
          description: 'مواد الكهرباء والإنارة',
          category: 'مواد أولية',
          amount: 6400,
          date: '2026-12-04',
        },
        {
          id: generateId(),
          description: 'دفعة أولى لليد العاملة',
          category: 'يد عاملة',
          amount: 7500,
          date: '2026-12-12',
        },
      ],
    },
    {
      id: generateId(),
      name: 'تركيب مطبخ عصري - فيلا النخيل',
      client: 'السيدة سلمى الإدريسي',
      startDate: '2027-01-15',
      endDate: '2027-02-05',
      price: 34000,
      status: 'جديد',
      notes: 'بانتظار استلام القياسات النهائية للرخام.',
      createdAt: '2026-12-20T14:00:00.000Z',
      expenses: [],
    },
  ];

  const partners: Partner[] = [
    {id: generateId(), name: 'رشيد أولحاج', role: 'شريك مسيّر', ratio: 50},
    {id: generateId(), name: 'يوسف التازي', role: 'شريك تقني', ratio: 30},
    {id: generateId(), name: 'أمين السعيدي', role: 'شريك مموّل', ratio: 20},
  ];

  const estimations: SavedEstimation[] = [
    {
      id: generateId(),
      title: 'تقدير تهيئة صالون وغرفتين',
      client: 'السيد طارق المنصوري',
      createdAt: '2026-12-18',
      lines: [
        {
          itemId: catalog[0].id,
          name: catalog[0].name,
          unit: catalog[0].unit,
          unitPrice: catalog[0].unitPrice,
          quantity: 140,
        },
        {
          itemId: catalog[1].id,
          name: catalog[1].name,
          unit: catalog[1].unit,
          unitPrice: catalog[1].unitPrice,
          quantity: 65,
        },
      ],
      marginPercent: 15,
      discountAmount: 600,
      subtotal: 14100,
      total: 15615,
    },
  ];

  return {workshops, partners, priceCatalog: catalog, estimations};
}
