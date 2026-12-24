import {FolderPlus, Pencil, Search, Trash2} from 'lucide-react';
import {useMemo, useState} from 'react';
import {ORASH_STATUSES, type Orash, type OrashStatus} from '../types';
import {
  calculateOrashProfit,
  calculateProfitMargin,
  calculateTotalExpenses,
  formatCurrency,
  formatDate,
  formatPercent,
  getStatusColorClass,
} from '../utils/calculations';

interface WorkshopsViewProps {
  workshops: Orash[];
  currency: string;
  onAddWorkshop: () => void;
  onSelectWorkshop: (id: string) => void;
  onEditWorkshop: (workshop: Orash) => void;
  onDeleteWorkshop: (workshop: Orash) => void;
  onLoadSample: () => void;
}

type SortKey = 'newest' | 'profit_desc' | 'price_desc' | 'name_asc';

export function WorkshopsView({
  workshops,
  currency,
  onAddWorkshop,
  onSelectWorkshop,
  onEditWorkshop,
  onDeleteWorkshop,
  onLoadSample,
}: WorkshopsViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrashStatus>('all');
  const [sortBy, setSortBy] = useState<SortKey>('newest');

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = workshops.filter((w) => {
      if (statusFilter !== 'all' && w.status !== statusFilter) return false;
      if (!query) return true;
      return (
        w.name.toLowerCase().includes(query) ||
        w.client.toLowerCase().includes(query) ||
        (w.notes || '').toLowerCase().includes(query)
      );
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'profit_desc':
          return calculateOrashProfit(b) - calculateOrashProfit(a);
        case 'price_desc':
          return b.price - a.price;
        case 'name_asc':
          return a.name.localeCompare(b.name, 'ar');
        case 'newest':
        default:
          return (b.startDate || b.createdAt).localeCompare(a.startDate || a.createdAt);
      }
    });
  }, [workshops, search, statusFilter, sortBy]);

  const totals = useMemo(() => {
    const price = filtered.reduce((sum, w) => sum + w.price, 0);
    const expenses = filtered.reduce((sum, w) => sum + calculateTotalExpenses(w), 0);
    return {price, expenses, profit: price - expenses};
  }, [filtered]);

  if (workshops.length === 0) {
    return (
      <section className="surface-card px-6 py-20 text-center">
        <div className="mx-auto mb-4 h-px w-10 bg-[#b08d52]" aria-hidden="true" />
        <h2 className="font-display text-xl font-semibold text-[#0e1b18]">
          لا توجد أوراش مسجلة حالياً
        </h2>
        <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-[#556661]">
          أضف أول ورش لتتبع بيانات العميل والتواريخ والمصاريف وحساب صافي الربح تلقائياً.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onAddWorkshop}
            className="btn-primary inline-flex items-center gap-2 whitespace-nowrap px-6 py-2.5 text-sm font-medium"
          >
            <FolderPlus className="h-4 w-4" />
            إضافة أول ورش
          </button>
          <button
            type="button"
            onClick={onLoadSample}
            className="btn-secondary whitespace-nowrap px-5 py-2.5 text-sm font-medium"
          >
            تحميل أمثلة للتجربة
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7a8d87]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث باسم الورش أو العميل..."
              className="input-field w-full py-2.5 pr-10 pl-3.5 text-sm placeholder:text-[#8ea09a]"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto rounded-xl bg-[#e6ebe9] p-1">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                statusFilter === 'all'
                  ? 'bg-white text-[#0e1b18] shadow-[0_1px_2px_rgba(14,27,24,0.06)]'
                  : 'text-[#556661] hover:text-[#0e1b18]'
              }`}
            >
              الكل ({workshops.length})
            </button>
            {ORASH_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                  statusFilter === status
                    ? 'bg-white text-[#0e1b18] shadow-[0_1px_2px_rgba(14,27,24,0.06)]'
                    : 'text-[#556661] hover:text-[#0e1b18]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortKey)}
          aria-label="ترتيب الأوراش"
          className="input-field w-full px-3.5 py-2.5 text-xs font-medium sm:w-44"
        >
          <option value="newest">الأحدث تاريخاً</option>
          <option value="profit_desc">الأعلى ربحاً</option>
          <option value="price_desc">الأعلى ثمناً</option>
          <option value="name_asc">الاسم (أ-ي)</option>
        </select>
      </div>

      {/* Data Table */}
      <section className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-right text-sm">
            <thead className="border-b border-[#e9eeec] bg-[#f7f9f8] text-xs font-medium text-[#61736d]">
              <tr>
                <th className="px-6 py-3.5">الورش والعميل</th>
                <th className="px-4 py-3.5">الحالة</th>
                <th className="px-4 py-3.5">المدة</th>
                <th className="px-4 py-3.5 text-left">الثمن الإجمالي</th>
                <th className="px-4 py-3.5 text-left">المصاريف</th>
                <th className="px-4 py-3.5 text-left">صافي الربح</th>
                <th className="px-4 py-3.5 text-left">الهامش</th>
                <th className="px-6 py-3.5 text-left">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f3f2]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-14 text-center text-sm text-[#61736d]">
                    لا توجد نتائج مطابقة للبحث أو التصفية الحالية.
                  </td>
                </tr>
              ) : (
                filtered.map((w) => {
                  const exp = calculateTotalExpenses(w);
                  const profit = calculateOrashProfit(w);
                  const margin = calculateProfitMargin(w);
                  return (
                    <tr
                      key={w.id}
                      onClick={() => onSelectWorkshop(w.id)}
                      className="cursor-pointer transition-colors hover:bg-[#f9fbfa]"
                    >
                      <td className="px-6 py-4">
                        <p className="font-medium text-[#0e1b18]">{w.name}</p>
                        <p className="mt-0.5 text-xs text-[#61736d]">
                          {w.client || 'عميل غير محدد'} · {w.expenses.length} مصاريف
                        </p>
                      </td>
                      <td
                        className={`px-4 py-4 text-xs font-semibold ${getStatusColorClass(
                          w.status,
                        )}`}
                      >
                        {w.status}
                      </td>
                      <td className="px-4 py-4 font-mono text-xs text-[#61736d] tabular-nums">
                        {formatDate(w.startDate)}
                        {w.endDate ? ` — ${formatDate(w.endDate)}` : ''}
                      </td>
                      <td className="px-4 py-4 text-left font-mono text-[#0e1b18] tabular-nums">
                        {formatCurrency(w.price, currency)}
                      </td>
                      <td className="px-4 py-4 text-left font-mono text-[#556661] tabular-nums">
                        {formatCurrency(exp, currency)}
                      </td>
                      <td
                        className={`px-4 py-4 text-left font-mono font-semibold tabular-nums ${
                          profit >= 0 ? 'text-[#0f4f46]' : 'text-red-700'
                        }`}
                      >
                        {formatCurrency(profit, currency)}
                      </td>
                      <td className="px-4 py-4 text-left font-mono text-xs text-[#61736d] tabular-nums">
                        {formatPercent(margin)}
                      </td>
                      <td
                        className="px-6 py-4 text-left"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditWorkshop(w)}
                            className="rounded-lg p-1.5 text-[#7a8d87] transition-colors hover:bg-[#eef2f0] hover:text-[#0e1b18]"
                            aria-label={`تعديل ${w.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteWorkshop(w)}
                            className="rounded-lg p-1.5 text-[#7a8d87] transition-colors hover:bg-red-50 hover:text-red-700"
                            aria-label={`حذف ${w.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {filtered.length > 0 && (
              <tfoot className="border-t border-[#e2e7e5] bg-[#f7f9f8] text-xs font-semibold text-[#3b4d48]">
                <tr>
                  <td colSpan={3} className="px-6 py-3.5 tabular-nums">
                    المجموع ({filtered.length} أوراش)
                  </td>
                  <td className="px-4 py-3.5 text-left font-mono tabular-nums">
                    {formatCurrency(totals.price, currency)}
                  </td>
                  <td className="px-4 py-3.5 text-left font-mono tabular-nums">
                    {formatCurrency(totals.expenses, currency)}
                  </td>
                  <td
                    className={`px-4 py-3.5 text-left font-mono tabular-nums ${
                      totals.profit >= 0 ? 'text-[#0f4f46]' : 'text-red-700'
                    }`}
                  >
                    {formatCurrency(totals.profit, currency)}
                  </td>
                  <td className="px-4 py-3.5 text-left font-mono tabular-nums">
                    {totals.price > 0 ? formatPercent((totals.profit / totals.price) * 100) : '0%'}
                  </td>
                  <td className="px-6 py-3.5" />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>
    </div>
  );
}
