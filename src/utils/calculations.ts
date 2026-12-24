import type {
  BackupPayload,
  EstimationLine,
  Orash,
  Partner,
  SavedEstimation,
} from '../types';

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function calculateTotalExpenses(orash: Orash): number {
  return orash.expenses.reduce((sum, exp) => sum + (Number.isFinite(exp.amount) ? exp.amount : 0), 0);
}

export function calculateOrashProfit(orash: Orash): number {
  return orash.price - calculateTotalExpenses(orash);
}

export function calculateProfitMargin(orash: Orash): number {
  if (orash.price <= 0) {
    return 0;
  }
  return (calculateOrashProfit(orash) / orash.price) * 100;
}

export function calculateTotalRatio(partners: Partner[]): number {
  return partners.reduce((sum, partner) => sum + (Number.isFinite(partner.ratio) ? partner.ratio : 0), 0);
}

export interface PartnerShare {
  partner: Partner;
  shareAmount: number;
  effectiveRatio: number;
}

export function calculatePartnerShares(partners: Partner[], profit: number): PartnerShare[] {
  return partners.map((partner) => ({
    partner,
    effectiveRatio: partner.ratio,
    shareAmount: profit * (partner.ratio / 100),
  }));
}

export function calculateEstimationSubtotal(lines: EstimationLine[]): number {
  return lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
}

export function calculateEstimationTotal(
  lines: EstimationLine[],
  marginPercent: number,
  discountAmount: number,
): {subtotal: number; marginValue: number; total: number} {
  const subtotal = calculateEstimationSubtotal(lines);
  const safeMargin = Number.isFinite(marginPercent) ? marginPercent : 0;
  const safeDiscount = Number.isFinite(discountAmount) ? Math.max(0, discountAmount) : 0;
  const marginValue = subtotal * (safeMargin / 100);
  const total = Math.max(0, subtotal + marginValue - safeDiscount);
  return {subtotal, marginValue, total};
}

export function formatNumber(amount: number, decimals = 2): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const hasFraction = Math.abs(safe % 1) > 0.001;
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: hasFraction ? decimals : 0,
    maximumFractionDigits: decimals,
  }).format(safe);
}

export function formatCurrency(amount: number, currencySymbol: string): string {
  const formatted = formatNumber(amount, 2);
  return `${formatted} ${currencySymbol}`;
}

export function formatPercent(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${formatNumber(safe, 1)}%`;
}

export function formatDate(isoDate: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function validateBackupPayload(input: unknown): {
  valid: boolean;
  error?: string;
  payload?: BackupPayload;
} {
  if (!input || typeof input !== 'object') {
    return {valid: false, error: 'الملف غير صالح أو لا يحتوي على بيانات JSON صحيحة.'};
  }
  const obj = input as Record<string, unknown>;
  if (!obj.data || typeof obj.data !== 'object') {
    return {valid: false, error: 'بنية ملف النسخة الاحتياطية غير مكتملة (القسم data مفقود).'};
  }
  const data = obj.data as Record<string, unknown>;
  if (
    !Array.isArray(data.workshops) ||
    !Array.isArray(data.partners) ||
    !Array.isArray(data.priceCatalog) ||
    !Array.isArray(data.estimations)
  ) {
    return {
      valid: false,
      error: 'ملف النسخة الاحتياطية لا يحتوي على الجداول الأساسية المطلوبة.',
    };
  }

  for (const w of data.workshops) {
    if (!w || typeof w !== 'object' || typeof (w as Orash).name !== 'string') {
      return {valid: false, error: 'بيانات أحد الأوراش داخل الملف غير صالحة.'};
    }
    if (!Array.isArray((w as Orash).expenses)) {
      return {valid: false, error: 'قائمة المصاريف لأحد الأوراش غير صالحة.'};
    }
  }

  for (const p of data.partners) {
    if (!p || typeof p !== 'object' || typeof (p as Partner).name !== 'string') {
      return {valid: false, error: 'بيانات أحد الشركاء داخل الملف غير صالحة.'};
    }
  }

  for (const e of data.estimations) {
    if (!e || typeof e !== 'object' || typeof (e as SavedEstimation).title !== 'string') {
      return {valid: false, error: 'بيانات أحد التقديرات المحفوظة غير صالحة.'};
    }
  }

  return {valid: true, payload: input as BackupPayload};
}

export function getStatusColorClass(status: Orash['status']): string {
  switch (status) {
    case 'قيد التنفيذ':
      return 'text-[#0f4f46]';
    case 'مكتمل':
      return 'text-emerald-800';
    case 'متوقف':
      return 'text-red-700';
    case 'جديد':
    default:
      return 'text-[#556661]';
  }
}
