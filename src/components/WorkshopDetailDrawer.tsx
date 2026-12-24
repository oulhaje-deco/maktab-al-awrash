import {Pencil, Plus, Trash2, X} from 'lucide-react';
import {useEffect, useState, type FormEvent} from 'react';
import {
  EXPENSE_CATEGORIES,
  ORASH_STATUSES,
  type Expense,
  type Orash,
  type OrashStatus,
} from '../types';
import {
  calculateOrashProfit,
  calculateProfitMargin,
  calculateTotalExpenses,
  formatCurrency,
  formatDate,
  formatPercent,
  getTodayISO,
} from '../utils/calculations';

interface WorkshopDetailDrawerProps {
  workshop: Orash | null;
  currency: string;
  onClose: () => void;
  onEdit: (workshop: Orash) => void;
  onDelete: (workshop: Orash) => void;
  onStatusChange: (workshopId: string, status: OrashStatus) => void;
  onAddExpense: (workshopId: string, expense: Omit<Expense, 'id'>) => void;
  onDeleteExpense: (workshopId: string, expenseId: string) => void;
}

export function WorkshopDetailDrawer({
  workshop,
  currency,
  onClose,
  onEdit,
  onDelete,
  onStatusChange,
  onAddExpense,
  onDeleteExpense,
}: WorkshopDetailDrawerProps) {
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [error, setError] = useState('');

  useEffect(() => {
    if (!workshop) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [workshop, onClose]);

  useEffect(() => {
    setError('');
  }, [workshop?.id]);

  if (!workshop) return null;

  const totalExpenses = calculateTotalExpenses(workshop);
  const profit = calculateOrashProfit(workshop);
  const margin = calculateProfitMargin(workshop);

  const handleExpenseSubmit = (event: FormEvent) => {
    event.preventDefault();
    const numericAmount = Number(amount);
    if (!description.trim()) {
      setError('يرجى كتابة وصف المصروف.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('يرجى إدخال مبلغ مصروف أكبر من صفر.');
      return;
    }
    onAddExpense(workshop.id, {
      description: description.trim(),
      category,
      amount: numericAmount,
      date: date || getTodayISO(),
    });
    setDescription('');
    setAmount('');
    setDate(getTodayISO());
    setError('');
  };

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-[#0e1b18]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`تفاصيل ورش ${workshop.name}`}
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-xl flex-col border-r border-[#e2e7e5] bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#e9eeec] px-6 py-5">
          <div className="min-w-0">
            <h2 className="truncate font-display text-lg font-semibold text-[#0e1b18]">
              {workshop.name}
            </h2>
            <p className="mt-1 text-xs text-[#61736d]">
              {workshop.client || 'عميل غير محدد'}
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              {formatDate(workshop.startDate)}
              {workshop.endDate ? ` — ${formatDate(workshop.endDate)}` : ''}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(workshop)}
              className="rounded-lg p-2 text-[#61736d] transition-colors hover:bg-[#f3f5f4] hover:text-[#0e1b18]"
              aria-label="تعديل الورش"
              title="تعديل الورش"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(workshop)}
              className="rounded-lg p-2 text-[#61736d] transition-colors hover:bg-red-50 hover:text-red-700"
              aria-label="حذف الورش"
              title="حذف الورش"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-[#7a8d87] transition-colors hover:bg-[#f3f5f4] hover:text-[#0e1b18]"
              aria-label="إغلاق"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          {/* Status selector */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-[#61736d]">حالة الورش</span>
            <div className="flex items-center gap-1 rounded-xl bg-[#e6ebe9] p-1">
              {ORASH_STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onStatusChange(workshop.id, s)}
                  className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                    workshop.status === s
                      ? 'bg-white text-[#0e1b18] shadow-[0_1px_2px_rgba(14,27,24,0.06)]'
                      : 'text-[#556661] hover:text-[#0e1b18]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Financial Summary Row */}
          <div className="grid grid-cols-3 divide-x divide-x-reverse divide-[#e2e7e5] rounded-2xl border border-[#e2e7e5] bg-[#f7f9f8]">
            <div className="p-4">
              <p className="text-[11px] font-medium text-[#61736d]">الثمن المتفق عليه</p>
              <p className="mt-1.5 font-mono text-sm font-semibold text-[#0e1b18] tabular-nums">
                {formatCurrency(workshop.price, currency)}
              </p>
            </div>
            <div className="p-4">
              <p className="text-[11px] font-medium text-[#61736d]">إجمالي المصاريف</p>
              <p className="mt-1.5 font-mono text-sm font-semibold text-[#0e1b18] tabular-nums">
                {formatCurrency(totalExpenses, currency)}
              </p>
            </div>
            <div className="p-4">
              <p className="text-[11px] font-medium text-[#61736d]">
                صافي الربح ({formatPercent(margin)})
              </p>
              <p
                className={`mt-1.5 font-mono text-sm font-semibold tabular-nums ${
                  profit >= 0 ? 'text-[#0f4f46]' : 'text-red-700'
                }`}
              >
                {formatCurrency(profit, currency)}
              </p>
            </div>
          </div>

          {workshop.notes && (
            <div className="border-b border-[#eef2f0] pb-4">
              <p className="text-xs font-medium text-[#61736d]">ملاحظات</p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#3b4d48]">{workshop.notes}</p>
            </div>
          )}

          {/* Add Expense Form */}
          <section>
            <h3 className="font-display text-sm font-semibold text-[#0e1b18]">
              إضافة مصروف جديد
            </h3>
            <form onSubmit={handleExpenseSubmit} className="mt-3 space-y-3">
              {error && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {error}
                </p>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="وصف المصروف (مثال: شراء إسمنت)"
                  className="input-field px-3.5 py-2.5 text-sm placeholder:text-[#8ea09a]"
                />
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="input-field px-3.5 py-2.5 text-sm"
                >
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder={`المبلغ (${currency})`}
                  className="input-field px-3.5 py-2.5 font-mono text-sm tabular-nums placeholder:text-[#8ea09a]"
                />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="input-field px-3.5 py-2.5 font-mono text-sm tabular-nums"
                />
                <button
                  type="submit"
                  className="btn-primary inline-flex items-center justify-center gap-1.5 whitespace-nowrap px-4 py-2.5 text-sm font-medium"
                >
                  <Plus className="h-4 w-4" />
                  إضافة
                </button>
              </div>
            </form>
          </section>

          {/* Expenses Table */}
          <section className="pt-2">
            <div className="flex items-baseline justify-between border-b border-[#e9eeec] pb-2.5">
              <h3 className="font-display text-sm font-semibold text-[#0e1b18]">سجل المصاريف</h3>
              <span className="text-xs text-[#61736d] tabular-nums">
                {workshop.expenses.length} بنود
              </span>
            </div>

            {workshop.expenses.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#61736d]">
                لا توجد مصاريف مسجلة لهذا الورش بعد.
              </p>
            ) : (
              <div className="divide-y divide-[#f0f3f2]">
                {workshop.expenses.map((exp) => (
                  <div
                    key={exp.id}
                    className="flex items-center justify-between gap-3 py-3.5 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[#0e1b18]">{exp.description}</p>
                      <p className="mt-0.5 text-xs text-[#61736d]">
                        {exp.category}
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono tabular-nums">{formatDate(exp.date)}</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="font-mono font-medium text-[#0e1b18] tabular-nums">
                        {formatCurrency(exp.amount, currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteExpense(workshop.id, exp.id)}
                        className="rounded-lg p-1.5 text-[#7a8d87] transition-colors hover:bg-red-50 hover:text-red-700"
                        aria-label={`حذف مصروف ${exp.description}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
