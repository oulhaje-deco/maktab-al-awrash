export type OrashStatus = 'جديد' | 'قيد التنفيذ' | 'مكتمل' | 'متوقف';

export interface Expense {
  id: string;
  description: string;
  category: string;
  amount: number;
  date: string;
}

export interface Orash {
  id: string;
  name: string;
  client: string;
  startDate: string;
  endDate: string;
  price: number;
  expenses: Expense[];
  status: OrashStatus;
  notes?: string;
  createdAt: string;
}

export interface Partner {
  id: string;
  name: string;
  role: string;
  ratio: number; // Percentage 0..100
}

export interface PriceItem {
  id: string;
  name: string;
  unit: string;
  unitPrice: number;
  category: string;
}

export interface EstimationLine {
  itemId: string;
  name: string;
  unit: string;
  unitPrice: number;
  quantity: number;
}

export interface SavedEstimation {
  id: string;
  title: string;
  client: string;
  createdAt: string;
  lines: EstimationLine[];
  marginPercent: number;
  discountAmount: number;
  subtotal: number;
  total: number;
}

export interface LockConfig {
  enabled: boolean;
  salt: string;
  hash: string;
  autoLockOnReload: boolean;
}

export interface AppSettings {
  businessName: string;
  currency: string;
  lock: LockConfig;
}

export interface AppState {
  workshops: Orash[];
  partners: Partner[];
  priceCatalog: PriceItem[];
  estimations: SavedEstimation[];
  settings: AppSettings;
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  app: string;
  data: Omit<AppState, 'settings'> & {
    settings: Pick<AppSettings, 'businessName' | 'currency'>;
  };
}

export type ActiveTab = 'dashboard' | 'workshops' | 'partnership' | 'estimation' | 'backup';

export const ORASH_STATUSES: OrashStatus[] = ['جديد', 'قيد التنفيذ', 'مكتمل', 'متوقف'];

export const EXPENSE_CATEGORIES = [
  'مواد أولية',
  'يد عاملة',
  'نقل وتوصيل',
  'كراء معدات',
  'مصاريف متنوعة',
];

export const ITEM_UNITS = ['م²', 'متر طولي', 'قطعة', 'يوم عمل', 'كلغ', 'مقطوعية'];

export const CURRENCY_OPTIONS = [
  {code: 'MAD', label: 'درهم مغربي (د.م.)', symbol: 'د.م.'},
  {code: 'SAR', label: 'ريال سعودي (ر.س.)', symbol: 'ر.س.'},
  {code: 'AED', label: 'درهم إماراتي (د.إ.)', symbol: 'د.إ.'},
  {code: 'DZD', label: 'دينار جزائري (د.ج.)', symbol: 'د.ج.'},
  {code: 'EGP', label: 'جنيه مصري (ج.م.)', symbol: 'ج.م.'},
  {code: 'USD', label: 'دولار أمريكي ($)', symbol: '$'},
  {code: 'EUR', label: 'يورو (€)', symbol: '€'},
];
