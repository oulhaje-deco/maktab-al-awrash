import type {AppState, BackupPayload, Orash} from '../types';
import {calculateOrashProfit, calculateTotalExpenses, getTodayISO} from './calculations';

const STORAGE_KEY = 'orash_manager_state_v1';

export const DEFAULT_APP_STATE: AppState = {
  workshops: [],
  partners: [],
  priceCatalog: [],
  estimations: [],
  settings: {
    businessName: 'مكتب الأوراش',
    currency: 'د.م.',
    lock: {
      enabled: false,
      salt: '',
      hash: '',
      autoLockOnReload: true,
    },
  },
};

export function loadAppState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APP_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      workshops: Array.isArray(parsed.workshops) ? parsed.workshops : [],
      partners: Array.isArray(parsed.partners) ? parsed.partners : [],
      priceCatalog: Array.isArray(parsed.priceCatalog) ? parsed.priceCatalog : [],
      estimations: Array.isArray(parsed.estimations) ? parsed.estimations : [],
      settings: {
        businessName: parsed.settings?.businessName || DEFAULT_APP_STATE.settings.businessName,
        currency: parsed.settings?.currency || DEFAULT_APP_STATE.settings.currency,
        lock: {
          enabled: Boolean(parsed.settings?.lock?.enabled),
          salt: parsed.settings?.lock?.salt || '',
          hash: parsed.settings?.lock?.hash || '',
          autoLockOnReload:
            typeof parsed.settings?.lock?.autoLockOnReload === 'boolean'
              ? parsed.settings.lock.autoLockOnReload
              : true,
        },
      },
    };
  } catch {
    return DEFAULT_APP_STATE;
  }
}

export function saveAppState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors silently; backup reminder handles export
  }
}

export function createBackupPayload(state: AppState): BackupPayload {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    app: 'orash-manager',
    data: {
      workshops: state.workshops,
      partners: state.partners,
      priceCatalog: state.priceCatalog,
      estimations: state.estimations,
      settings: {
        businessName: state.settings.businessName,
        currency: state.settings.currency,
      },
    },
  };
}

export function downloadJsonBackup(state: AppState): string {
  const payload = createBackupPayload(state);
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], {type: 'application/json;charset=utf-8'});
  const filename = `orash-backup-${getTodayISO()}.json`;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
  return filename;
}

function escapeCsvCell(value: string | number): string {
  const text = String(value ?? '');
  if (text.includes(',') || text.includes('"') || text.includes('\n')) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function downloadWorkshopsCsv(workshops: Orash[], currency: string): string {
  const headers = [
    'اسم الورش',
    'العميل',
    'الحالة',
    'تاريخ البداية',
    'تاريخ النهاية',
    `الثمن الإجمالي (${currency})`,
    `إجمالي المصاريف (${currency})`,
    `صافي الربح (${currency})`,
  ];
  const rows = workshops.map((w) => [
    w.name,
    w.client,
    w.status,
    w.startDate,
    w.endDate,
    w.price.toFixed(2),
    calculateTotalExpenses(w).toFixed(2),
    calculateOrashProfit(w).toFixed(2),
  ]);
  const csvBody = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  // Prepend UTF-8 BOM so Microsoft Excel reads Arabic correctly
  const blob = new Blob([`\uFEFF${csvBody}`], {type: 'text/csv;charset=utf-8'});
  const filename = `orash-workshops-${getTodayISO()}.csv`;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
  return filename;
}

export function generateSalt(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashPasscode(passcode: string, salt: string): Promise<string> {
  const input = `${salt}:${passcode}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const buffer = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback deterministic digest if Web Crypto is unavailable
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export async function verifyPasscode(
  passcode: string,
  salt: string,
  expectedHash: string,
): Promise<boolean> {
  const actual = await hashPasscode(passcode, salt);
  return actual === expectedHash;
}
