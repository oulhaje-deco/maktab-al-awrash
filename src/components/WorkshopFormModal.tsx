import {X} from 'lucide-react';
import {useEffect, useState, type FormEvent} from 'react';
import {ORASH_STATUSES, type Orash, type OrashStatus} from '../types';
import {getTodayISO} from '../utils/calculations';

interface WorkshopFormModalProps {
  open: boolean;
  initialWorkshop?: Orash | null;
  prefill?: {name?: string; client?: string; price?: number; notes?: string} | null;
  currency: string;
  onSave: (data: {
    id?: string;
    name: string;
    client: string;
    startDate: string;
    endDate: string;
    price: number;
    status: OrashStatus;
    notes: string;
  }) => void;
  onClose: () => void;
}

export function WorkshopFormModal({
  open,
  initialWorkshop,
  prefill,
  currency,
  onSave,
  onClose,
}: WorkshopFormModalProps) {
  const [name, setName] = useState('');
  const [client, setClient] = useState('');
  const [startDate, setStartDate] = useState(getTodayISO());
  const [endDate, setEndDate] = useState('');
  const [price, setPrice] = useState('');
  const [status, setStatus] = useState<OrashStatus>('جديد');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialWorkshop) {
      setName(initialWorkshop.name);
      setClient(initialWorkshop.client);
      setStartDate(initialWorkshop.startDate || getTodayISO());
      setEndDate(initialWorkshop.endDate || '');
      setPrice(String(initialWorkshop.price));
      setStatus(initialWorkshop.status);
      setNotes(initialWorkshop.notes || '');
    } else {
      setName(prefill?.name || '');
      setClient(prefill?.client || '');
      setStartDate(getTodayISO());
      setEndDate('');
      setPrice(prefill?.price !== undefined ? String(prefill.price) : '');
      setStatus('جديد');
      setNotes(prefill?.notes || '');
    }
    setError('');
  }, [open, initialWorkshop, prefill]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const numericPrice = Number(price);

    if (!trimmedName) {
      setError('يرجى إدخال اسم الورش.');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      setError('يرجى إدخال ثمن إجمالي صحيح (0 أو أكثر).');
      return;
    }
    if (startDate && endDate && endDate < startDate) {
      setError('تاريخ النهاية لا يمكن أن يكون قبل تاريخ البداية.');
      return;
    }

    onSave({
      id: initialWorkshop?.id,
      name: trimmedName,
      client: client.trim(),
      startDate,
      endDate,
      price: numericPrice,
      status,
      notes: notes.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e1b18]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="workshop-form-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#e2e7e5] bg-white p-7 shadow-[0_24px_50px_-20px_rgba(14,27,24,0.22)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#eef2f0] pb-4">
          <h2
            id="workshop-form-title"
            className="font-display text-lg font-semibold text-[#0e1b18]"
          >
            {initialWorkshop ? 'تعديل بيانات الورش' : 'إضافة ورش جديد'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#7a8d87] transition-colors hover:bg-[#f3f5f4] hover:text-[#0e1b18]"
            aria-label="إغلاق"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="orash-name" className="block text-xs font-medium text-[#3b4d48]">
              اسم الورش *
            </label>
            <input
              id="orash-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: تشطيب شقة حي السلام"
              className="input-field mt-1.5 w-full px-3.5 py-2.5 text-sm placeholder:text-[#8ea09a]"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="orash-client" className="block text-xs font-medium text-[#3b4d48]">
                اسم العميل
              </label>
              <input
                id="orash-client"
                type="text"
                value={client}
                onChange={(e) => setClient(e.target.value)}
                placeholder="مثال: السيد محمد"
                className="input-field mt-1.5 w-full px-3.5 py-2.5 text-sm placeholder:text-[#8ea09a]"
              />
            </div>

            <div>
              <label htmlFor="orash-status" className="block text-xs font-medium text-[#3b4d48]">
                حالة الورش
              </label>
              <select
                id="orash-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as OrashStatus)}
                className="input-field mt-1.5 w-full px-3.5 py-2.5 text-sm"
              >
                {ORASH_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="orash-start" className="block text-xs font-medium text-[#3b4d48]">
                تاريخ البداية
              </label>
              <input
                id="orash-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="input-field mt-1.5 w-full px-3.5 py-2.5 font-mono text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="orash-end" className="block text-xs font-medium text-[#3b4d48]">
                تاريخ النهاية المتوقع
              </label>
              <input
                id="orash-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="input-field mt-1.5 w-full px-3.5 py-2.5 font-mono text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="orash-price" className="block text-xs font-medium text-[#3b4d48]">
              الثمن الإجمالي المتفق عليه ({currency}) *
            </label>
            <input
              id="orash-price"
              type="number"
              step="any"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="0"
              className="input-field mt-1.5 w-full px-3.5 py-2.5 font-mono text-sm tabular-nums placeholder:text-[#8ea09a]"
            />
          </div>

          <div>
            <label htmlFor="orash-notes" className="block text-xs font-medium text-[#3b4d48]">
              ملاحظات إضافية
            </label>
            <textarea
              id="orash-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="تفاصيل العنوان أو طبيعة الأشغال أو شروط الدفع..."
              className="input-field mt-1.5 w-full resize-none px-3.5 py-2.5 text-sm placeholder:text-[#8ea09a]"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#eef2f0] pt-5">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary whitespace-nowrap px-4 py-2.5 text-sm font-medium"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="btn-primary whitespace-nowrap px-6 py-2.5 text-sm font-medium"
            >
              {initialWorkshop ? 'حفظ التعديلات' : 'إضافة الورش'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
