import {Plus, Scale, Trash2, Users} from 'lucide-react';
import {useMemo, useState, type FormEvent} from 'react';
import type {Orash, Partner} from '../types';
import {
  calculateOrashProfit,
  calculatePartnerShares,
  calculateTotalRatio,
  formatCurrency,
  formatPercent,
} from '../utils/calculations';

interface PartnershipViewProps {
  partners: Partner[];
  workshops: Orash[];
  currency: string;
  onAddPartner: (name: string, role: string, ratio: number) => void;
  onUpdatePartnerRatio: (id: string, ratio: number) => void;
  onUpdatePartnerDetails: (id: string, name: string, role: string) => void;
  onDeletePartner: (partner: Partner) => void;
  onReplaceRatios: (updates: Array<{id: string; ratio: number}>) => void;
}

type ProfitScope = 'all' | 'completed' | 'workshop' | 'custom';

const BAR_COLORS = [
  'bg-[#0f4f46]',
  'bg-[#b08d52]',
  'bg-[#29403a]',
  'bg-[#6c857d]',
  'bg-[#1f6e62]',
  'bg-[#8a6f3d]',
];

export function PartnershipView({
  partners,
  workshops,
  currency,
  onAddPartner,
  onUpdatePartnerRatio,
  onDeletePartner,
  onReplaceRatios,
}: PartnershipViewProps) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [ratio, setRatio] = useState('');
  const [formError, setFormError] = useState('');

  const [scope, setScope] = useState<ProfitScope>('all');
  const [selectedWorkshopId, setSelectedWorkshopId] = useState<string>('');
  const [customProfit, setCustomProfit] = useState('');

  const totalRatio = useMemo(() => calculateTotalRatio(partners), [partners]);
  const isBalanced = partners.length > 0 && Math.abs(totalRatio - 100) < 0.01;

  const targetProfit = useMemo(() => {
    switch (scope) {
      case 'completed':
        return workshops
          .filter((w) => w.status === 'مكتمل')
          .reduce((sum, w) => sum + calculateOrashProfit(w), 0);
      case 'workshop': {
        const chosen = workshops.find((w) => w.id === selectedWorkshopId) || workshops[0];
        return chosen ? calculateOrashProfit(chosen) : 0;
      }
      case 'custom': {
        const val = Number(customProfit);
        return Number.isFinite(val) ? val : 0;
      }
      case 'all':
      default:
        return workshops.reduce((sum, w) => sum + calculateOrashProfit(w), 0);
    }
  }, [scope, workshops, selectedWorkshopId, customProfit]);

  const shares = useMemo(
    () => calculatePartnerShares(partners, targetProfit),
    [partners, targetProfit],
  );

  const totalDistributed = useMemo(
    () => shares.reduce((sum, s) => sum + s.shareAmount, 0),
    [shares],
  );

  const handleAddPartner = (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const numRatio = Number(ratio);
    if (!trimmedName) {
      setFormError('يرجى إدخال اسم الشريك.');
      return;
    }
    if (!Number.isFinite(numRatio) || numRatio < 0 || numRatio > 100) {
      setFormError('يجب أن تكون النسبة بين 0 و 100.');
      return;
    }
    onAddPartner(trimmedName, role.trim() || 'شريك', numRatio);
    setName('');
    setRole('');
    setRatio('');
    setFormError('');
  };

  const handleEqualize = () => {
    if (partners.length === 0) return;
    const base = Math.floor((100 / partners.length) * 100) / 100;
    const remainder = Number((100 - base * partners.length).toFixed(2));
    onReplaceRatios(
      partners.map((p, idx) => ({
        id: p.id,
        ratio: idx === 0 ? Number((base + remainder).toFixed(2)) : base,
      })),
    );
  };

  const handleNormalize = () => {
    if (partners.length === 0 || totalRatio <= 0) return;
    let running = 0;
    const updates = partners.map((p, idx) => {
      if (idx === partners.length - 1) {
        return {id: p.id, ratio: Number((100 - running).toFixed(2))};
      }
      const next = Number(((p.ratio / totalRatio) * 100).toFixed(2));
      running += next;
      return {id: p.id, ratio: next};
    });
    onReplaceRatios(updates);
  };

  const remainingRatio = Number((100 - totalRatio).toFixed(2));

  return (
    <div className="space-y-6">
      {/* Scope & Profit Summary */}
      <section className="surface-card p-6 sm:p-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0e1b18]">
              الربح القابل للتوزيع
            </h2>
            <p className="mt-1 text-xs text-[#61736d]">
              اختر مصدر الربح الذي ترغب في احتساب حصة كل شريك انطلاقاً منه
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#e6ebe9] p-1">
            {(
              [
                ['all', 'جميع الأوراش'],
                ['completed', 'المكتملة فقط'],
                ['workshop', 'ورش محدد'],
                ['custom', 'مبلغ مخصص'],
              ] as Array<[ProfitScope, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setScope(key)}
                className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all ${
                  scope === key
                    ? 'bg-white text-[#0e1b18] shadow-[0_1px_2px_rgba(14,27,24,0.06)]'
                    : 'text-[#556661] hover:text-[#0e1b18]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 border-t border-[#eef2f0] pt-6 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium text-[#61736d]">صافي الربح المعتمد</p>
            <p
              className={`mt-2 font-mono text-[26px] font-semibold tracking-tight tabular-nums ${
                targetProfit >= 0 ? 'text-[#0f4f46]' : 'text-red-700'
              }`}
            >
              {formatCurrency(targetProfit, currency)}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-[#61736d]">مجموع نسب الشراكة</p>
            <p
              className={`mt-2 font-mono text-[26px] font-semibold tracking-tight tabular-nums ${
                partners.length === 0
                  ? 'text-[#9cb0aa]'
                  : isBalanced
                    ? 'text-emerald-800'
                    : 'text-amber-800'
              }`}
            >
              {formatPercent(totalRatio)}
            </p>
            {partners.length > 0 && !isBalanced && (
              <p className="mt-1 text-xs text-amber-800 tabular-nums">
                {remainingRatio > 0
                  ? `متبقي ${formatPercent(remainingRatio)} لاكتمال 100%`
                  : `زيادة بمقدار ${formatPercent(Math.abs(remainingRatio))} عن 100%`}
              </p>
            )}
          </div>

          <div>
            {scope === 'workshop' ? (
              <div>
                <label
                  htmlFor="partner-workshop-select"
                  className="block text-xs font-medium text-[#61736d]"
                >
                  اختر الورش
                </label>
                {workshops.length === 0 ? (
                  <p className="mt-2 text-xs text-[#61736d]">لا توجد أوراش مسجلة بعد.</p>
                ) : (
                  <select
                    id="partner-workshop-select"
                    value={selectedWorkshopId || workshops[0]?.id || ''}
                    onChange={(e) => setSelectedWorkshopId(e.target.value)}
                    className="input-field mt-1.5 w-full px-3.5 py-2.5 text-sm"
                  >
                    {workshops.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({formatCurrency(calculateOrashProfit(w), currency)})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ) : scope === 'custom' ? (
              <div>
                <label
                  htmlFor="custom-profit-input"
                  className="block text-xs font-medium text-[#61736d]"
                >
                  أدخل مبلغ الربح ({currency})
                </label>
                <input
                  id="custom-profit-input"
                  type="number"
                  step="any"
                  value={customProfit}
                  onChange={(e) => setCustomProfit(e.target.value)}
                  placeholder="مثال: 50000"
                  className="input-field mt-1.5 w-full px-3.5 py-2.5 font-mono text-sm tabular-nums"
                />
              </div>
            ) : (
              <div>
                <p className="text-xs font-medium text-[#61736d]">المبلغ الموزّع فعلياً</p>
                <p className="mt-2 font-mono text-[26px] font-semibold tracking-tight text-[#0e1b18] tabular-nums">
                  {formatCurrency(totalDistributed, currency)}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Stacked Distribution Bar */}
        {partners.length > 0 && (
          <div className="mt-7">
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#eef2f0]">
              {partners.map((p, idx) => (
                <div
                  key={p.id}
                  className={`${BAR_COLORS[idx % BAR_COLORS.length]} h-full transition-all duration-200`}
                  style={{width: `${Math.max(0, (p.ratio / Math.max(100, totalRatio)) * 100)}%`}}
                  title={`${p.name}: ${formatPercent(p.ratio)}`}
                />
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#556661]">
              {partners.map((p, idx) => (
                <span key={p.id} className="inline-flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-sm ${BAR_COLORS[idx % BAR_COLORS.length]}`}
                    aria-hidden="true"
                  />
                  <span className="font-medium text-[#0e1b18]">{p.name}</span>
                  <span className="font-mono text-[#61736d] tabular-nums">
                    {formatPercent(p.ratio)}
                  </span>
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Add Partner Form */}
        <section className="surface-card p-6">
          <h3 className="font-display text-base font-semibold text-[#0e1b18]">
            إضافة شريك جديد
          </h3>
          <p className="mt-1 text-xs text-[#61736d]">
            حدّد اسم الشريك ودوره ونسبة مساهمته من الأرباح
          </p>

          <form onSubmit={handleAddPartner} className="mt-5 space-y-4">
            {formError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {formError}
              </div>
            )}

            <div>
              <label htmlFor="partner-name" className="block text-xs font-medium text-[#3b4d48]">
                اسم الشريك *
              </label>
              <input
                id="partner-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: أحمد العمراني"
                className="input-field mt-1.5 w-full px-3.5 py-2.5 text-sm placeholder:text-[#8ea09a]"
              />
            </div>

            <div>
              <label htmlFor="partner-role" className="block text-xs font-medium text-[#3b4d48]">
                الصفة أو الدور
              </label>
              <input
                id="partner-role"
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="مثال: شريك مسيّر / مموّل"
                className="input-field mt-1.5 w-full px-3.5 py-2.5 text-sm placeholder:text-[#8ea09a]"
              />
            </div>

            <div>
              <label htmlFor="partner-ratio" className="block text-xs font-medium text-[#3b4d48]">
                النسبة المئوية (%) *
              </label>
              <input
                id="partner-ratio"
                type="number"
                step="any"
                min="0"
                max="100"
                value={ratio}
                onChange={(e) => setRatio(e.target.value)}
                placeholder={remainingRatio > 0 ? String(remainingRatio) : '0'}
                className="input-field mt-1.5 w-full px-3.5 py-2.5 font-mono text-sm tabular-nums placeholder:text-[#8ea09a]"
              />
            </div>

            <button
              type="submit"
              className="btn-primary inline-flex w-full items-center justify-center gap-2 whitespace-nowrap px-4 py-2.5 text-sm font-medium"
            >
              <Plus className="h-4 w-4" />
              إضافة الشريك
            </button>
          </form>
        </section>

        {/* Partners Shares Table */}
        <section className="surface-card overflow-hidden lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e9eeec] px-6 py-5">
            <h3 className="font-display text-base font-semibold text-[#0e1b18]">
              جدول الشركاء والحصص
            </h3>
            {partners.length > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleEqualize}
                  className="btn-secondary inline-flex items-center gap-1.5 whitespace-nowrap px-3.5 py-1.5 text-xs font-medium"
                >
                  <Scale className="h-3.5 w-3.5" />
                  توزيع بالتساوي
                </button>
                {!isBalanced && totalRatio > 0 && (
                  <button
                    type="button"
                    onClick={handleNormalize}
                    className="whitespace-nowrap rounded-xl border border-[#d6c29d] bg-[#f8f3ea] px-3.5 py-1.5 text-xs font-medium text-[#7e6029] transition-colors hover:bg-[#f2e8d7]"
                  >
                    موازنة إلى 100%
                  </button>
                )}
              </div>
            )}
          </div>

          {partners.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
              <Users className="h-8 w-8 text-[#b9c6c2]" />
              <p className="mt-3 font-display text-sm font-semibold text-[#0e1b18]">
                لا يوجد شركاء مسجلون
              </p>
              <p className="mt-1 text-xs text-[#61736d]">
                استخدم النموذج المقابل لإضافة الشركاء وتحديد نسبة كل منهم.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-right text-sm">
                <thead className="border-b border-[#e9eeec] bg-[#f7f9f8] text-xs font-medium text-[#61736d]">
                  <tr>
                    <th className="px-6 py-3.5">الشريك</th>
                    <th className="px-4 py-3.5">النسبة (%)</th>
                    <th className="px-4 py-3.5 text-left">الحصة من الربح</th>
                    <th className="px-6 py-3.5 text-left">حذف</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0f3f2]">
                  {shares.map(({partner, shareAmount}, idx) => (
                    <tr key={partner.id} className="transition-colors hover:bg-[#f9fbfa]">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <span
                            className={`h-2.5 w-2.5 shrink-0 rounded-sm ${
                              BAR_COLORS[idx % BAR_COLORS.length]
                            }`}
                            aria-hidden="true"
                          />
                          <div>
                            <p className="font-medium text-[#0e1b18]">{partner.name}</p>
                            <p className="text-xs text-[#61736d]">{partner.role || 'شريك'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            step="any"
                            min="0"
                            max="100"
                            aria-label={`نسبة ${partner.name}`}
                            value={partner.ratio}
                            onChange={(e) => {
                              const parsed = Number(e.target.value);
                              if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 100) {
                                onUpdatePartnerRatio(partner.id, parsed);
                              }
                            }}
                            className="input-field w-20 px-2.5 py-1.5 font-mono text-sm tabular-nums"
                          />
                          <span className="text-xs text-[#61736d]">%</span>
                        </div>
                      </td>
                      <td
                        className={`px-4 py-4 text-left font-mono font-semibold tabular-nums ${
                          shareAmount >= 0 ? 'text-[#0f4f46]' : 'text-red-700'
                        }`}
                      >
                        {formatCurrency(shareAmount, currency)}
                      </td>
                      <td className="px-6 py-4 text-left">
                        <button
                          type="button"
                          onClick={() => onDeletePartner(partner)}
                          className="rounded-lg p-1.5 text-[#7a8d87] transition-colors hover:bg-red-50 hover:text-red-700"
                          aria-label={`حذف الشريك ${partner.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t border-[#e2e7e5] bg-[#f7f9f8] text-xs font-semibold text-[#3b4d48]">
                  <tr>
                    <td className="px-6 py-3.5">المجموع</td>
                    <td
                      className={`px-4 py-3.5 font-mono tabular-nums ${
                        isBalanced ? 'text-emerald-800' : 'text-amber-800'
                      }`}
                    >
                      {formatPercent(totalRatio)}
                    </td>
                    <td className="px-4 py-3.5 text-left font-mono tabular-nums">
                      {formatCurrency(totalDistributed, currency)}
                    </td>
                    <td className="px-6 py-3.5" />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
