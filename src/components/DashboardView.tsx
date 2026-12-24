import {ArrowLeft, Calculator, FolderPlus, Layers, Users} from 'lucide-react';
import type {ActiveTab, Orash, Partner} from '../types';
import {
  calculateOrashProfit,
  calculatePartnerShares,
  calculateTotalExpenses,
  calculateTotalRatio,
  formatCurrency,
  formatDate,
  formatPercent,
  getStatusColorClass,
} from '../utils/calculations';

interface DashboardViewProps {
  workshops: Orash[];
  partners: Partner[];
  estimationsCount: number;
  currency: string;
  onAddWorkshop: () => void;
  onSelectWorkshop: (id: string) => void;
  onNavigate: (tab: ActiveTab) => void;
  onLoadSample: () => void;
}

const STUDIO_HERO_IMAGE = '/src/assets/images/orash_studio_hero_1798122597473.jpg';

export function DashboardView({
  workshops,
  partners,
  estimationsCount,
  currency,
  onAddWorkshop,
  onSelectWorkshop,
  onNavigate,
  onLoadSample,
}: DashboardViewProps) {
  const totalRevenue = workshops.reduce((sum, w) => sum + w.price, 0);
  const totalExpenses = workshops.reduce((sum, w) => sum + calculateTotalExpenses(w), 0);
  const totalProfit = totalRevenue - totalExpenses;
  const overallMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;
  const activeCount = workshops.filter((w) => w.status === 'قيد التنفيذ').length;
  const completedCount = workshops.filter((w) => w.status === 'مكتمل').length;

  const totalPartnerRatio = calculateTotalRatio(partners);
  const partnerShares = calculatePartnerShares(partners, totalProfit);
  const maxBarValue = Math.max(
    1,
    ...workshops.map((w) => Math.max(w.price, calculateTotalExpenses(w))),
  );

  if (workshops.length === 0 && partners.length === 0) {
    return (
      <div className="space-y-8">
        {/* Balanced 2-column Editorial Hero */}
        <section className="surface-card grid grid-cols-1 items-stretch overflow-hidden lg:grid-cols-12">
          <div className="flex flex-col justify-center p-8 sm:p-12 lg:col-span-6">
            <div className="mb-4 h-px w-10 bg-[#b08d52]" aria-hidden="true" />
            <h2 className="font-display text-2xl font-semibold leading-snug text-[#0e1b18] sm:text-[32px]">
              إدارة أوراشك بدقة مالية ووضوح تام
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#52635e] sm:text-[15px]">
              مساحة عمل عربية متكاملة لتتبع كل ورش ومصاريفه، حساب صافي الربح تلقائياً،
              توزيع حصص الشركاء، وإعداد تقديرات أثمنة احترافية جاهزة للطباعة.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onAddWorkshop}
                className="btn-primary inline-flex items-center gap-2 whitespace-nowrap px-6 py-3 text-sm font-medium"
              >
                <FolderPlus className="h-4 w-4" />
                إضافة أول ورش
              </button>
              <button
                type="button"
                onClick={onLoadSample}
                className="btn-secondary whitespace-nowrap px-5 py-3 text-sm font-medium"
              >
                تحميل أمثلة للتجربة
              </button>
            </div>
          </div>

          <div className="relative min-h-[260px] bg-gradient-to-br from-[#e7ecea] to-[#cfd8d5] lg:col-span-6 lg:min-h-[380px]">
            <img
              src={STUDIO_HERO_IMAGE}
              alt="مكتب هندسة وتشطيب داخلي راقٍ مع مخططات وأدوات قياس نحاسية"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </section>

        {/* Clean 3-column Module Entry Cards */}
        <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <button
            type="button"
            onClick={() => onNavigate('workshops')}
            className="surface-card group flex flex-col items-start p-7 text-right transition-all duration-200 hover:border-[#c2cdc9]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef5f3] text-[#0f4f46] transition-colors group-hover:bg-[#0f4f46] group-hover:text-white">
              <Layers className="h-[18px] w-[18px]" />
            </div>
            <h3 className="mt-5 font-display text-base font-semibold text-[#0e1b18]">
              01. تتبع الأوراش والمصاريف
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#556661]">
              تسجيل كل ورش مع تفاصيل العميل والتواريخ والمصاريف اليومية لحساب صافي الربح فوراً.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('partnership')}
            className="surface-card group flex flex-col items-start p-7 text-right transition-all duration-200 hover:border-[#c2cdc9]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f8f3ea] text-[#9a783d] transition-colors group-hover:bg-[#0f4f46] group-hover:text-white">
              <Users className="h-[18px] w-[18px]" />
            </div>
            <h3 className="mt-5 font-display text-base font-semibold text-[#0e1b18]">
              02. إدارة الشراكة والأرباح
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#556661]">
              توزيع الأرباح بين الشركاء بدقة مع موازنة النسب إلى 100% وحساب حصة كل ورش.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('estimation')}
            className="surface-card group flex flex-col items-start p-7 text-right transition-all duration-200 hover:border-[#c2cdc9]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef5f3] text-[#0f4f46] transition-colors group-hover:bg-[#0f4f46] group-hover:text-white">
              <Calculator className="h-[18px] w-[18px]" />
            </div>
            <h3 className="mt-5 font-display text-base font-semibold text-[#0e1b18]">
              03. تقدير ثمن الورشة
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#556661]">
              دليل أسعار خاص بك وحاسبة تقديرات سريعة مع طباعة العرض وتحويله إلى ورش بنقرة واحدة.
            </p>
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Executive Hero KPI Strip */}
      <section className="surface-card grid grid-cols-1 divide-y divide-[#e9eeec] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x lg:divide-x-reverse">
        <div className="p-6 sm:border-b sm:border-[#e9eeec] lg:border-b-0">
          <p className="text-xs font-medium text-[#61736d]">إجمالي الأثمنة المتفق عليها</p>
          <p className="mt-2.5 font-mono text-[26px] font-semibold tracking-tight text-[#0e1b18] tabular-nums">
            {formatCurrency(totalRevenue, currency)}
          </p>
          <p className="mt-2 text-xs text-[#6e807a] tabular-nums">
            {workshops.length} أوراش · {completedCount} مكتمل
          </p>
        </div>

        <div className="p-6 sm:border-b sm:border-r sm:border-[#e9eeec] lg:border-b-0 lg:border-r-0">
          <p className="text-xs font-medium text-[#61736d]">إجمالي المصاريف المسجلة</p>
          <p className="mt-2.5 font-mono text-[26px] font-semibold tracking-tight text-[#0e1b18] tabular-nums">
            {formatCurrency(totalExpenses, currency)}
          </p>
          <p className="mt-2 text-xs text-[#6e807a] tabular-nums">
            {totalRevenue > 0
              ? `${formatPercent((totalExpenses / totalRevenue) * 100)} من إجمالي الأوراش`
              : 'لم تُسجّل أوراش بعد'}
          </p>
        </div>

        <div className="p-6">
          <p className="text-xs font-medium text-[#61736d]">صافي الربح الإجمالي</p>
          <p
            className={`mt-2.5 font-mono text-[26px] font-semibold tracking-tight tabular-nums ${
              totalProfit >= 0 ? 'text-[#0f4f46]' : 'text-red-700'
            }`}
          >
            {formatCurrency(totalProfit, currency)}
          </p>
          <p className="mt-2 text-xs text-[#6e807a] tabular-nums">
            هامش الربح {formatPercent(overallMargin)}
          </p>
        </div>

        <div className="p-6 sm:border-r sm:border-[#e9eeec] lg:border-r-0">
          <p className="text-xs font-medium text-[#61736d]">النشاط الحالي</p>
          <p className="mt-2.5 font-mono text-[26px] font-semibold tracking-tight text-[#0e1b18] tabular-nums">
            {activeCount}
          </p>
          <p className="mt-2 text-xs text-[#6e807a] tabular-nums">
            قيد التنفيذ · {partners.length} شركاء · {estimationsCount} تقديرات
          </p>
        </div>
      </section>

      {/* Financial Comparison & Partner Snapshot */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="surface-card lg:col-span-2">
          <div className="flex items-center justify-between gap-4 border-b border-[#e9eeec] px-6 py-5">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0e1b18]">
                مقارنة المداخيل والمصاريف
              </h2>
              <p className="mt-1 text-xs text-[#61736d]">
                توازن الأوراش المسجلة بين القيمة الإجمالية والمصروف الفعلي
              </p>
            </div>
            <div className="hidden items-center gap-4 text-xs text-[#556661] sm:flex">
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#0f4f46]" aria-hidden="true" />
                الثمن
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#b08d52]" aria-hidden="true" />
                المصاريف
              </span>
            </div>
          </div>

          <div className="divide-y divide-[#f0f3f2] px-6 py-2">
            {workshops.slice(0, 6).map((w) => {
              const expenses = calculateTotalExpenses(w);
              const profit = calculateOrashProfit(w);
              const priceWidth = Math.max(2, (w.price / maxBarValue) * 100);
              const expWidth = expenses > 0 ? Math.max(2, (expenses / maxBarValue) * 100) : 0;

              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onSelectWorkshop(w.id)}
                  className="block w-full py-4 text-right transition-colors hover:bg-[#fafbfb]"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-medium text-[#0e1b18]">{w.name}</span>
                      <span className="mx-2 text-[#cbd4d1]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs text-[#61736d]">{w.client || 'عميل غير محدد'}</span>
                    </div>
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        profit >= 0 ? 'text-[#0f4f46]' : 'text-red-700'
                      }`}
                    >
                      صافي {formatCurrency(profit, currency)}
                    </span>
                  </div>
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center gap-3">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#eef2f0]">
                        <div
                          className="h-full rounded-full bg-[#0f4f46] transition-all duration-200"
                          style={{width: `${priceWidth}%`}}
                        />
                      </div>
                      <span className="w-24 shrink-0 text-left font-mono text-[11px] text-[#445650] tabular-nums">
                        {formatCurrency(w.price, currency)}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#eef2f0]">
                        <div
                          className="h-full rounded-full bg-[#b08d52] transition-all duration-200"
                          style={{width: `${expWidth}%`}}
                        />
                      </div>
                      <span className="w-24 shrink-0 text-left font-mono text-[11px] text-[#6e807a] tabular-nums">
                        {formatCurrency(expenses, currency)}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="surface-card flex flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-[#e9eeec] px-6 py-5">
            <h2 className="font-display text-base font-semibold text-[#0e1b18]">
              توزيع الأرباح
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('partnership')}
              className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-[#0f4f46] hover:text-[#0b3d36]"
            >
              إدارة
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
          </div>

          {partners.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
              <p className="text-sm text-[#556661]">لم تتم إضافة أي شركاء بعد.</p>
              <button
                type="button"
                onClick={() => onNavigate('partnership')}
                className="btn-secondary mt-4 whitespace-nowrap px-4 py-2 text-xs font-medium"
              >
                إضافة الشركاء والنسب
              </button>
            </div>
          ) : (
            <div className="flex-1 divide-y divide-[#f0f3f2] px-6 py-2">
              {partnerShares.map(({partner, shareAmount}, idx) => (
                <div key={partner.id} className="py-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-medium text-[#0e1b18]">{partner.name}</span>
                    <span className="font-mono text-sm font-semibold text-[#0e1b18] tabular-nums">
                      {formatCurrency(shareAmount, currency)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 text-xs text-[#61736d]">
                    <span>{partner.role || 'شريك'}</span>
                    <span className="font-mono tabular-nums">{formatPercent(partner.ratio)}</span>
                  </div>
                  <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#eef2f0]">
                    <div
                      className={`h-full rounded-full ${
                        idx % 2 === 0 ? 'bg-[#0f4f46]' : 'bg-[#b08d52]'
                      }`}
                      style={{width: `${Math.min(100, Math.max(0, partner.ratio))}%`}}
                    />
                  </div>
                </div>
              ))}
              {Math.abs(totalPartnerRatio - 100) > 0.01 && (
                <div className="py-3 text-xs text-amber-800 tabular-nums">
                  مجموع النسب الحالي {formatPercent(totalPartnerRatio)} (المثالي 100%)
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Recent Workshops Table */}
      <section className="surface-card overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-[#e9eeec] px-6 py-5">
          <h2 className="font-display text-base font-semibold text-[#0e1b18]">أحدث الأوراش</h2>
          <button
            type="button"
            onClick={() => onNavigate('workshops')}
            className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-[#0f4f46] hover:text-[#0b3d36]"
          >
            عرض الكل
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-right text-sm">
            <thead className="border-b border-[#e9eeec] bg-[#f7f9f8] text-xs font-medium text-[#61736d]">
              <tr>
                <th className="px-6 py-3.5">الورش</th>
                <th className="px-4 py-3.5">العميل</th>
                <th className="px-4 py-3.5">الحالة</th>
                <th className="px-4 py-3.5">تاريخ البداية</th>
                <th className="px-4 py-3.5 text-left">الثمن</th>
                <th className="px-4 py-3.5 text-left">المصاريف</th>
                <th className="px-6 py-3.5 text-left">صافي الربح</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f3f2]">
              {workshops.slice(0, 5).map((w) => {
                const exp = calculateTotalExpenses(w);
                const profit = calculateOrashProfit(w);
                return (
                  <tr
                    key={w.id}
                    onClick={() => onSelectWorkshop(w.id)}
                    className="cursor-pointer transition-colors hover:bg-[#f9fbfa]"
                  >
                    <td className="px-6 py-4 font-medium text-[#0e1b18]">{w.name}</td>
                    <td className="px-4 py-4 text-[#556661]">{w.client || '—'}</td>
                    <td className={`px-4 py-4 text-xs font-semibold ${getStatusColorClass(w.status)}`}>
                      {w.status}
                    </td>
                    <td className="px-4 py-4 font-mono text-xs text-[#61736d] tabular-nums">
                      {formatDate(w.startDate)}
                    </td>
                    <td className="px-4 py-4 text-left font-mono text-[#0e1b18] tabular-nums">
                      {formatCurrency(w.price, currency)}
                    </td>
                    <td className="px-4 py-4 text-left font-mono text-[#556661] tabular-nums">
                      {formatCurrency(exp, currency)}
                    </td>
                    <td
                      className={`px-6 py-4 text-left font-mono font-semibold tabular-nums ${
                        profit >= 0 ? 'text-[#0f4f46]' : 'text-red-700'
                      }`}
                    >
                      {formatCurrency(profit, currency)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
