import {
  Download,
  FileSpreadsheet,
  Lock,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import {useRef, useState, type ChangeEvent, type FormEvent} from 'react';
import {
  CURRENCY_OPTIONS,
  type AppState,
  type BackupPayload,
  type LockConfig,
} from '../types';
import {validateBackupPayload} from '../utils/calculations';
import {
  downloadJsonBackup,
  downloadWorkshopsCsv,
  generateSalt,
  hashPasscode,
  verifyPasscode,
} from '../utils/storage';

interface BackupSecurityViewProps {
  state: AppState;
  onRestoreBackup: (payload: BackupPayload) => void;
  onUpdateSettings: (updates: {businessName?: string; currency?: string}) => void;
  onUpdateLock: (lock: LockConfig) => void;
  onLockNow: () => void;
  onRequestResetAll: () => void;
  onNotify: (text: string, tone: 'success' | 'error') => void;
}

export function BackupSecurityView({
  state,
  onRestoreBackup,
  onUpdateSettings,
  onUpdateLock,
  onLockNow,
  onRequestResetAll,
  onNotify,
}: BackupSecurityViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingBackup, setPendingBackup] = useState<{
    filename: string;
    payload: BackupPayload;
  } | null>(null);
  const [restoreError, setRestoreError] = useState('');

  // Business settings
  const [businessName, setBusinessName] = useState(state.settings.businessName);

  // Lock settings forms
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [lockError, setLockError] = useState('');
  const [lockBusy, setLockBusy] = useState(false);

  const handleExportJson = () => {
    const filename = downloadJsonBackup(state);
    onNotify(`تم تنزيل النسخة الاحتياطية: ${filename}`, 'success');
  };

  const handleExportCsv = () => {
    if (state.workshops.length === 0) {
      onNotify('لا توجد أوراش لتصديرها كملف CSV حالياً.', 'error');
      return;
    }
    const filename = downloadWorkshopsCsv(state.workshops, state.settings.currency);
    onNotify(`تم تصدير جدول الأوراش: ${filename}`, 'success');
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setRestoreError('');
    setPendingBackup(null);

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const result = validateBackupPayload(parsed);
      if (!result.valid || !result.payload) {
        setRestoreError(result.error || 'ملف النسخة الاحتياطية غير صالح.');
        return;
      }
      setPendingBackup({filename: file.name, payload: result.payload});
    } catch {
      setRestoreError('تعذّرت قراءة الملف. تأكد من أنه ملف JSON صحيح.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleConfirmRestore = () => {
    if (!pendingBackup) return;
    onRestoreBackup(pendingBackup.payload);
    setPendingBackup(null);
    setRestoreError('');
  };

  const handleSaveBusinessName = (event: FormEvent) => {
    event.preventDefault();
    const cleaned = businessName.trim();
    if (!cleaned) {
      onNotify('يرجى إدخال اسم المكتب أو النشاط.', 'error');
      return;
    }
    onUpdateSettings({businessName: cleaned});
    onNotify('تم حفظ إعدادات العرض بنجاح.', 'success');
  };

  const handleEnableOrChangeLock = async (event: FormEvent) => {
    event.preventDefault();
    setLockError('');

    if (state.settings.lock.enabled) {
      if (!currentPin) {
        setLockError('أدخل كلمة المرور الحالية أولاً.');
        return;
      }
      setLockBusy(true);
      const validCurrent = await verifyPasscode(
        currentPin,
        state.settings.lock.salt,
        state.settings.lock.hash,
      );
      if (!validCurrent) {
        setLockBusy(false);
        setLockError('كلمة المرور الحالية غير صحيحة.');
        return;
      }
    }

    if (newPin.length < 4) {
      setLockBusy(false);
      setLockError('يجب أن يتكون الرمز السري من 4 أحرف أو أرقام على الأقل.');
      return;
    }
    if (newPin !== confirmPin) {
      setLockBusy(false);
      setLockError('كلمتا المرور غير متطابقتين.');
      return;
    }

    setLockBusy(true);
    try {
      const salt = generateSalt();
      const hash = await hashPasscode(newPin, salt);
      onUpdateLock({
        enabled: true,
        salt,
        hash,
        autoLockOnReload: state.settings.lock.autoLockOnReload,
      });
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      onNotify(
        state.settings.lock.enabled
          ? 'تم تحديث كلمة المرور بنجاح.'
          : 'تم تفعيل قفل التطبيق بنجاح.',
        'success',
      );
    } finally {
      setLockBusy(false);
    }
  };

  const handleDisableLock = async () => {
    setLockError('');
    if (!currentPin) {
      setLockError('أدخل كلمة المرور الحالية لإلغاء القفل.');
      return;
    }
    setLockBusy(true);
    try {
      const validCurrent = await verifyPasscode(
        currentPin,
        state.settings.lock.salt,
        state.settings.lock.hash,
      );
      if (!validCurrent) {
        setLockError('كلمة المرور الحالية غير صحيحة.');
        return;
      }
      onUpdateLock({
        enabled: false,
        salt: '',
        hash: '',
        autoLockOnReload: true,
      });
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      onNotify('تم إلغاء قفل التطبيق.', 'success');
    } finally {
      setLockBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Backup & Restore */}
      <section className="surface-card p-6 sm:p-7">
        <div className="flex flex-col gap-2 border-b border-[#eef2f0] pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0e1b18]">
              النسخ الاحتياطي والاستعادة
            </h2>
            <p className="mt-1 text-xs text-[#61736d]">
              احفظ نسخة كاملة من بياناتك على جهازك واسترجعها في أي وقت
            </p>
          </div>
          <p className="text-xs text-[#61736d] tabular-nums">
            {state.workshops.length} أوراش · {state.partners.length} شركاء ·{' '}
            {state.priceCatalog.length} أسعار · {state.estimations.length} تقديرات
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="flex flex-col justify-between rounded-xl bg-[#f5f7f6] p-5">
            <div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0e1b18] text-[#d2b47d]">
                <Download className="h-4 w-4" />
              </div>
              <h3 className="mt-4 font-display text-sm font-semibold text-[#0e1b18]">
                تصدير نسخة JSON
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#556661]">
                يحفظ جميع الأوراش والمصاريف والشركاء ودليل الأسعار والتقديرات في ملف واحد.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportJson}
              className="btn-primary mt-5 inline-flex items-center justify-center gap-2 whitespace-nowrap px-4 py-2.5 text-xs font-medium"
            >
              <Download className="h-3.5 w-3.5" />
              تنزيل النسخة الاحتياطية
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-xl bg-[#f5f7f6] p-5">
            <div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#eef5f3] text-[#0f4f46]">
                <FileSpreadsheet className="h-4 w-4" />
              </div>
              <h3 className="mt-4 font-display text-sm font-semibold text-[#0e1b18]">
                تصدير جدول Excel (CSV)
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#556661]">
                ملف متوافق مع Excel باللغة العربية يتضمن ملخص الأوراش والمصاريف والأرباح.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="btn-secondary mt-5 inline-flex items-center justify-center gap-2 whitespace-nowrap px-4 py-2.5 text-xs font-medium"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              تصدير جدول الأوراش
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-xl bg-[#f5f7f6] p-5">
            <div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f8f3ea] text-[#9a783d]">
                <Upload className="h-4 w-4" />
              </div>
              <h3 className="mt-4 font-display text-sm font-semibold text-[#0e1b18]">
                استعادة من نسخة محفوظة
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#556661]">
                اختر ملف نسخة احتياطية بصيغة JSON لمعاينة محتواه قبل استبدال البيانات الحالية.
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-secondary mt-5 inline-flex items-center justify-center gap-2 whitespace-nowrap px-4 py-2.5 text-xs font-medium"
            >
              <Upload className="h-3.5 w-3.5" />
              اختيار ملف JSON
            </button>
          </div>
        </div>

        {restoreError && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
            {restoreError}
          </div>
        )}

        {pendingBackup && (
          <div className="mt-5 rounded-xl border border-[#c7d9d4] bg-[#eef5f3] p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-[#0e1b18]">
                  معاينة الملف: {pendingBackup.filename}
                </p>
                <p className="mt-1 text-xs text-[#445650] tabular-nums">
                  سيتم استبدال البيانات الحالية بـ {pendingBackup.payload.data.workshops.length}{' '}
                  أوراش · {pendingBackup.payload.data.partners.length} شركاء ·{' '}
                  {pendingBackup.payload.data.priceCatalog.length} أسعار ·{' '}
                  {pendingBackup.payload.data.estimations.length} تقديرات.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPendingBackup(null)}
                  className="btn-secondary whitespace-nowrap px-3.5 py-2 text-xs font-medium"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={handleConfirmRestore}
                  className="btn-primary whitespace-nowrap px-4 py-2 text-xs font-medium"
                >
                  تأكيد الاستعادة
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Application Lock */}
        <section className="surface-card p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4 border-b border-[#eef2f0] pb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0e1b18]">قفل التطبيق</h2>
              <p className="mt-1 text-xs text-[#61736d]">
                {state.settings.lock.enabled
                  ? 'الحماية مفعّلة محلياً بكلمة مرور مشفرة (SHA-256).'
                  : 'الحماية غير مفعّلة حالياً. عيّن رمزاً سرياً لقفل التطبيق.'}
              </p>
            </div>
            {state.settings.lock.enabled ? (
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#0f4f46]" />
            ) : (
              <Unlock className="h-5 w-5 shrink-0 text-[#8ea09a]" />
            )}
          </div>

          <form onSubmit={handleEnableOrChangeLock} className="mt-5 space-y-4">
            {lockError && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {lockError}
              </p>
            )}

            {state.settings.lock.enabled && (
              <div>
                <label htmlFor="lock-current" className="block text-xs font-medium text-[#3b4d48]">
                  كلمة المرور الحالية
                </label>
                <input
                  id="lock-current"
                  type="password"
                  value={currentPin}
                  onChange={(e) => setCurrentPin(e.target.value)}
                  placeholder="أدخل كلمة المرور الحالية"
                  className="input-field mt-1.5 w-full px-3.5 py-2.5 text-sm"
                  autoComplete="current-password"
                />
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="lock-new" className="block text-xs font-medium text-[#3b4d48]">
                  {state.settings.lock.enabled
                    ? 'كلمة المرور الجديدة'
                    : 'كلمة المرور أو الرمز السري'}
                </label>
                <input
                  id="lock-new"
                  type="password"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  placeholder="4 أحرف أو أرقام فأكثر"
                  className="input-field mt-1.5 w-full px-3.5 py-2.5 text-sm"
                  autoComplete="new-password"
                />
              </div>
              <div>
                <label htmlFor="lock-confirm" className="block text-xs font-medium text-[#3b4d48]">
                  تأكيد كلمة المرور
                </label>
                <input
                  id="lock-confirm"
                  type="password"
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value)}
                  placeholder="أعد إدخال الرمز"
                  className="input-field mt-1.5 w-full px-3.5 py-2.5 text-sm"
                  autoComplete="new-password"
                />
              </div>
            </div>

            {state.settings.lock.enabled && (
              <label className="flex items-center gap-2.5 text-xs text-[#3b4d48]">
                <input
                  type="checkbox"
                  checked={state.settings.lock.autoLockOnReload}
                  onChange={(e) =>
                    onUpdateLock({
                      ...state.settings.lock,
                      autoLockOnReload: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded border-[#cbd4d1] accent-[#0f4f46]"
                />
                قفل التطبيق تلقائياً عند إعادة فتح الصفحة
              </label>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={lockBusy}
                className="btn-primary whitespace-nowrap px-5 py-2.5 text-xs font-medium disabled:opacity-60"
              >
                {state.settings.lock.enabled ? 'تغيير كلمة المرور' : 'تفعيل القفل'}
              </button>

              {state.settings.lock.enabled && (
                <>
                  <button
                    type="button"
                    onClick={onLockNow}
                    className="btn-secondary inline-flex items-center gap-1.5 whitespace-nowrap px-4 py-2.5 text-xs font-medium"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    قفل التطبيق الآن
                  </button>
                  <button
                    type="button"
                    disabled={lockBusy}
                    onClick={handleDisableLock}
                    className="whitespace-nowrap rounded-xl px-3 py-2.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-50"
                  >
                    إلغاء القفل
                  </button>
                </>
              )}
            </div>
          </form>
        </section>

        {/* General Preferences & Reset */}
        <section className="surface-card flex flex-col justify-between p-6 sm:p-7">
          <div>
            <div className="border-b border-[#eef2f0] pb-4">
              <h2 className="font-display text-base font-semibold text-[#0e1b18]">
                إعدادات العرض
              </h2>
              <p className="mt-1 text-xs text-[#61736d]">
                تخصيص اسم المكتب الظاهر في عروض الثمن والعملة المستخدمة
              </p>
            </div>

            <form onSubmit={handleSaveBusinessName} className="mt-5 space-y-4">
              <div>
                <label htmlFor="pref-business" className="block text-xs font-medium text-[#3b4d48]">
                  اسم المكتب أو الشركة
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    id="pref-business"
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="input-field flex-1 px-3.5 py-2.5 text-sm"
                  />
                  <button
                    type="submit"
                    className="btn-secondary whitespace-nowrap px-4 py-2.5 text-xs font-medium"
                  >
                    حفظ
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="pref-currency" className="block text-xs font-medium text-[#3b4d48]">
                  العملة الافتراضية
                </label>
                <select
                  id="pref-currency"
                  value={state.settings.currency}
                  onChange={(e) => {
                    onUpdateSettings({currency: e.target.value});
                    onNotify('تم تحديث العملة الافتراضية.', 'success');
                  }}
                  className="input-field mt-1.5 w-full px-3.5 py-2.5 text-sm"
                >
                  {CURRENCY_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.symbol}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </form>
          </div>

          <div className="mt-6 flex items-center justify-between gap-4 border-t border-[#eef2f0] pt-5">
            <div>
              <p className="text-xs font-semibold text-[#0e1b18]">مسح جميع البيانات المحلية</p>
              <p className="mt-0.5 text-[11px] text-[#61736d]">
                يُفضّل تنزيل نسخة احتياطية قبل تنفيذ هذا الإجراء.
              </p>
            </div>
            <button
              type="button"
              onClick={onRequestResetAll}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              مسح البيانات
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
