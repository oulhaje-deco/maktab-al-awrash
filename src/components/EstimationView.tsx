import {ArrowRight, FolderPlus, Plus, Printer, Save, Trash2} from 'lucide-react';
import {useMemo, useState, type FormEvent} from 'react';
import {
  ITEM_UNITS,
  type EstimationLine,
  type PriceItem,
  type SavedEstimation,
} from '../types';
import {
  calculateEstimationTotal,
  formatCurrency,
  formatDate,
  generateId,
  getTodayISO,
} from '../utils/calculations';

interface EstimationViewProps {
  priceCatalog: PriceItem[];
  estimations: SavedEstimation[];
  currency: string;
  businessName: string;
  onAddPriceItem: (item: Omit<PriceItem, 'id'>) => void;
  onUpdatePriceItem: (id: string, unitPrice: number) => void;
  onDeletePriceItem: (item: PriceItem) => void;
  onSaveEstimation: (estimation: SavedEstimation) => void;
  onDeleteEstimation: (estimation: SavedEstimation) => void;
  onConvertToWorkshop: (prefill: {
    name: string;
    client: string;
    price: number;
    notes: string;
  }) => void;
}

type SubTab = 'calculator' | 'catalog' | 'history';

export function EstimationView({
  priceCatalog,
  estimations,
  currency,
  businessName,
  onAddPriceItem,
  onUpdatePriceItem,
  onDeletePriceItem,
  onSaveEstimation,
  onDeleteEstimation,
  onConvertToWorkshop,
}: EstimationViewProps) {
  const [subTab, setSubTab] = useState<SubTab>('calculator');

  // Calculator state
  const [title, setTitle] = useState('');
  const [client, setClient] = useState('');
  const [lines, setLines] = useState<EstimationLine[]>([]);
  const [selectedCatalogId, setSelectedCatalogId] = useState('');
  const [quickQty, setQuickQty] = useState('1');
  const [marginPercent, setMarginPercent] = useState('0');
  const [discountAmount, setDiscountAmount] = useState('0');
  const [calcError, setCalcError] = useState('');

  // Custom line state
  const [customName, setCustomName] = useState('');
  const [customUnit, setCustomUnit] = useState(ITEM_UNITS[0]);
  const [customPrice, setCustomPrice] = useState('');
  const [customQty, setCustomQty] = useState('1');

  // Catalog form state
  const [catName, setCatName] = useState('');
  const [catCategory, setCatCategory] = useState('');
  const [catUnit, setCatUnit] = useState(ITEM_UNITS[0]);
  const [catPrice, setCatPrice] = useState('');
  const [catError, setCatError] = useState('');

  const {subtotal, marginValue, total} = useMemo(
    () =>
      calculateEstimationTotal(
        lines,
        Number(marginPercent) || 0,
        Number(discountAmount) || 0,
      ),
    [lines, marginPercent, discountAmount],
  );

  const handleAddFromCatalog = () => {
    const id = selectedCatalogId || priceCatalog[0]?.id;
    const item = priceCatalog.find((p) => p.id === id);
    const qty = Number(quickQty);
    if (!item) {
      setCalcError('أضف بنوداً في دليل الأسعار أولاً أو أدخل بنداً مخصصاً.');
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      setCalcError('يجب أن تكون الكمية أكبر من صفر.');
      return;
    }
    setLines((prev) => {
      const existing = prev.find((l) => l.itemId === item.id);
      if (existing) {
        return prev.map((l) =>
          l.itemId === item.id ? {...l, quantity: Number((l.quantity + qty).toFixed(2))} : l,
        );
      }
      return [
        ...prev,
        {
          itemId: item.id,
          name: item.name,
          unit: item.unit,
          unitPrice: item.unitPrice,
          quantity: qty,
        },
      ];
    });
    setQuickQty('1');
    setCalcError('');
  };

  const handleAddCustomLine = (event: FormEvent) => {
    event.preventDefault();
    const numPrice = Number(customPrice);
    const numQty = Number(customQty);
    if (!customName.trim()) {
      setCalcError('يرجى إدخال اسم البند المخصص.');
      return;
    }
    if (!Number.isFinite(numPrice) || numPrice < 0 || !Number.isFinite(numQty) || numQty <= 0) {
      setCalcError('يرجى التحقق من سعر الوحدة والكمية.');
      return;
    }
    setLines((prev) => [
      ...prev,
      {
        itemId: generateId(),
        name: customName.trim(),
        unit: customUnit,
        unitPrice: numPrice,
        quantity: numQty,
      },
    ]);
    setCustomName('');
    setCustomPrice('');
    setCustomQty('1');
    setCalcError('');
  };

  const handleUpdateLineQty = (itemId: string, newQty: number) => {
    if (!Number.isFinite(newQty) || newQty < 0) return;
    setLines((prev) => prev.map((l) => (l.itemId === itemId ? {...l, quantity: newQty} : l)));
  };

  const handleUpdateLinePrice = (itemId: string, newPrice: number) => {
    if (!Number.isFinite(newPrice) || newPrice < 0) return;
    setLines((prev) => prev.map((l) => (l.itemId === itemId ? {...l, unitPrice: newPrice} : l)));
  };

  const handleRemoveLine = (itemId: string) => {
    setLines((prev) => prev.filter((l) => l.itemId !== itemId));
  };

  const handleSave = () => {
    if (lines.length === 0) {
      setCalcError('أضف بنداً واحداً على الأقل قبل حفظ التقدير.');
      return;
    }
    const estimation: SavedEstimation = {
      id: generateId(),
      title: title.trim() || `تقدير أشغال ${formatDate(getTodayISO())}`,
      client: client.trim(),
      createdAt: getTodayISO(),
      lines,
      marginPercent: Number(marginPercent) || 0,
      discountAmount: Number(discountAmount) || 0,
      subtotal,
      total,
    };
    onSaveEstimation(estimation);
    setCalcError('');
  };

  const handleConvert = () => {
    if (lines.length === 0) {
      setCalcError('أضف بنوداً إلى التقدير قبل تحويله إلى ورش.');
      return;
    }
    const summaryLines = lines
      .map((l) => `- ${l.name}: ${l.quantity} ${l.unit} × ${l.unitPrice} ${currency}`)
      .join('\n');
    onConvertToWorkshop({
      name: title.trim() || 'ورش جديد من تقدير',
      client: client.trim(),
      price: Number(total.toFixed(2)),
      notes: summaryLines,
    });
  };

  const handleLoadSaved = (saved: SavedEstimation) => {
    setTitle(saved.title);
    setClient(saved.client);
    setLines(saved.lines);
    setMarginPercent(String(saved.marginPercent));
    setDiscountAmount(String(saved.discountAmount));
    setSubTab('calculator');
  };

  const handleAddCatalogItem = (event: FormEvent) => {
    event.preventDefault();
    const numericPrice = Number(catPrice);
    if (!catName.trim()) {
      setCatError('يرجى إدخال اسم البند أو الخدمة.');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      setCatError('يرجى إدخال سعر وحدة صحيح.');
      return;
    }
    onAddPriceItem({
      name: catName.trim(),
      category: catCategory.trim() || 'عام',
      unit: catUnit,
      unitPrice: numericPrice,
    });
    setCatName('');
    setCatCategory('');
    setCatPrice('');
    setCatError('');
  };

  return (
    <div className="space-y-6">
      {/* Sub Navigation Tabs */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 rounded-xl bg-[#e6ebe9] p-1">
          <button
            type="button"
            onClick={() => setSubTab('calculator')}
            className={`whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-medium transition-all ${
              subTab === 'calculator'
                ? 'bg-white text-[#0e1b18] shadow-[0_1px_2px_rgba(14,27,24,0.06)]'
                : 'text-[#556661] hover:text-[#0e1b18]'
            }`}
          >
            حاسبة التقدير
          </button>
          <button
            type="button"
            onClick={() => setSubTab('catalog')}
            className={`whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-medium transition-all ${
              subTab === 'catalog'
                ? 'bg-white text-[#0e1b18] shadow-[0_1px_2px_rgba(14,27,24,0.06)]'
                : 'text-[#556661] hover:text-[#0e1b18]'
            }`}
          >
            دليل الأسعار ({priceCatalog.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-medium transition-all ${
              subTab === 'history'
                ? 'bg-white text-[#0e1b18] shadow-[0_1px_2px_rgba(14,27,24,0.06)]'
                : 'text-[#556661] hover:text-[#0e1b18]'
            }`}
          >
            التقديرات المحفوظة ({estimations.length})
          </button>
        </div>

        {subTab === 'calculator' && lines.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-secondary inline-flex items-center gap-1.5 whitespace-nowrap px-3.5 py-2 text-xs font-medium"
            >
              <Printer className="h-3.5 w-3.5" />
              طباعة العرض
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="btn-secondary inline-flex items-center gap-1.5 whitespace-nowrap px-3.5 py-2 text-xs font-medium"
            >
              <Save className="h-3.5 w-3.5" />
              حفظ في السجل
            </button>
            <button
              type="button"
              onClick={handleConvert}
              className="btn-primary inline-flex items-center gap-1.5 whitespace-nowrap px-4 py-2 text-xs font-medium"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              تحويل إلى ورش
            </button>
          </div>
        )}
      </div>

      {/* Calculator Sub-view */}
      {subTab === 'calculator' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Item Selector Panel */}
          <div className="no-print space-y-5 lg:col-span-1">
            <section className="surface-card p-6">
              <h3 className="font-display text-sm font-semibold text-[#0e1b18]">
                إضافة من دليل الأسعار
              </h3>
              {priceCatalog.length === 0 ? (
                <div className="mt-3 text-xs text-[#61736d]">
                  <p>دليل الأسعار فارغ حالياً.</p>
                  <button
                    type="button"
                    onClick={() => setSubTab('catalog')}
                    className="mt-2.5 inline-flex items-center gap-1 font-medium text-[#0f4f46] hover:text-[#0b3d36]"
                  >
                    أضف بنود الأسعار
                    <ArrowRight className="h-3.5 w-3.5 rotate-180" />
                  </button>
                </div>
              ) : (
                <div className="mt-3.5 space-y-3">
                  <select
                    value={selectedCatalogId || priceCatalog[0]?.id || ''}
                    onChange={(e) => setSelectedCatalogId(e.target.value)}
                    aria-label="اختيار بند من دليل الأسعار"
                    className="input-field w-full px-3 py-2.5 text-sm"
                  >
                    {priceCatalog.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} — {formatCurrency(item.unitPrice, currency)} / {item.unit}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="any"
                      min="0.01"
                      value={quickQty}
                      onChange={(e) => setQuickQty(e.target.value)}
                      placeholder="الكمية"
                      className="input-field w-28 px-3 py-2.5 font-mono text-sm tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={handleAddFromCatalog}
                      className="btn-primary inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap px-3 py-2.5 text-sm font-medium"
                    >
                      <Plus className="h-4 w-4" />
                      إدراج البند
                    </button>
                  </div>
                </div>
              )}
            </section>

            <section className="surface-card p-6">
              <h3 className="font-display text-sm font-semibold text-[#0e1b18]">
                بند مخصص مباشر
              </h3>
              <form onSubmit={handleAddCustomLine} className="mt-3.5 space-y-3">
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="وصف البند"
                  className="input-field w-full px-3.5 py-2.5 text-sm placeholder:text-[#8ea09a]"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    value={customUnit}
                    onChange={(e) => setCustomUnit(e.target.value)}
                    className="input-field px-2.5 py-2.5 text-xs"
                  >
                    {ITEM_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={customPrice}
                    onChange={(e) => setCustomPrice(e.target.value)}
                    placeholder={`ثمن الوحدة (${currency})`}
                    className="input-field px-3 py-2.5 font-mono text-xs tabular-nums"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    value={customQty}
                    onChange={(e) => setCustomQty(e.target.value)}
                    placeholder="الكمية"
                    className="input-field w-28 px-3 py-2.5 font-mono text-sm tabular-nums"
                  />
                  <button
                    type="submit"
                    className="btn-secondary inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap px-3 py-2.5 text-sm font-medium"
                  >
                    <Plus className="h-4 w-4" />
                    إضافة
                  </button>
                </div>
              </form>
            </section>
          </div>

          {/* Printable Quote Sheet */}
          <section className="surface-card print-surface overflow-hidden lg:col-span-2">
            <div className="border-b border-[#e9eeec] px-6 py-5">
              <div className="hidden justify-between pb-4 print:flex">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#0e1b18]">{businessName}</h2>
                  <p className="text-xs text-[#61736d]">عرض ثمن وتقدير أشغال</p>
                </div>
                <p className="font-mono text-xs text-[#61736d] tabular-nums">
                  {formatDate(getTodayISO())}
                </p>
              </div>

              {calcError && (
                <div className="no-print mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  {calcError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="est-title" className="block text-xs font-medium text-[#61736d]">
                    عنوان التقدير
                  </label>
                  <input
                    id="est-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="مثال: تقدير تهيئة شقة"
                    className="input-field mt-1.5 w-full px-3.5 py-2.5 text-sm placeholder:text-[#8ea09a] print:border-0 print:px-0 print:font-semibold"
                  />
                </div>
                <div>
                  <label htmlFor="est-client" className="block text-xs font-medium text-[#61736d]">
                    اسم العميل
                  </label>
                  <input
                    id="est-client"
                    type="text"
                    value={client}
                    onChange={(e) => setClient(e.target.value)}
                    placeholder="اسم الزبون أو المؤسسة"
                    className="input-field mt-1.5 w-full px-3.5 py-2.5 text-sm placeholder:text-[#8ea09a] print:border-0 print:px-0"
                  />
                </div>
              </div>
            </div>

            {lines.length === 0 ? (
              <div className="px-6 py-20 text-center text-sm text-[#61736d]">
                اختر بنوداً من دليل الأسعار أو أضف بنداً مخصصاً لبدء احتساب تقدير الورشة.
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[540px] text-right text-sm">
                    <thead className="border-b border-[#e9eeec] bg-[#f7f9f8] text-xs font-medium text-[#61736d]">
                      <tr>
                        <th className="px-6 py-3.5">البند</th>
                        <th className="px-3 py-3.5">ثمن الوحدة</th>
                        <th className="px-3 py-3.5">الكمية</th>
                        <th className="px-4 py-3.5 text-left">المجموع</th>
                        <th className="no-print px-4 py-3.5 text-left">حذف</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f0f3f2]">
                      {lines.map((line) => (
                        <tr key={line.itemId}>
                          <td className="px-6 py-3.5">
                            <p className="font-medium text-[#0e1b18]">{line.name}</p>
                            <p className="text-xs text-[#61736d]">{line.unit}</p>
                          </td>
                          <td className="px-3 py-3.5">
                            <input
                              type="number"
                              step="any"
                              min="0"
                              aria-label={`ثمن وحدة ${line.name}`}
                              value={line.unitPrice}
                              onChange={(e) =>
                                handleUpdateLinePrice(line.itemId, Number(e.target.value))
                              }
                              className="input-field w-24 px-2.5 py-1.5 font-mono text-xs tabular-nums print:border-0 print:px-0"
                            />
                          </td>
                          <td className="px-3 py-3.5">
                            <input
                              type="number"
                              step="any"
                              min="0"
                              aria-label={`كمية ${line.name}`}
                              value={line.quantity}
                              onChange={(e) =>
                                handleUpdateLineQty(line.itemId, Number(e.target.value))
                              }
                              className="input-field w-20 px-2.5 py-1.5 font-mono text-xs tabular-nums print:border-0 print:px-0"
                            />
                          </td>
                          <td className="px-4 py-3.5 text-left font-mono font-medium text-[#0e1b18] tabular-nums">
                            {formatCurrency(line.unitPrice * line.quantity, currency)}
                          </td>
                          <td className="no-print px-4 py-3.5 text-left">
                            <button
                              type="button"
                              onClick={() => handleRemoveLine(line.itemId)}
                              className="rounded-lg p-1.5 text-[#7a8d87] transition-colors hover:bg-red-50 hover:text-red-700"
                              aria-label={`إزالة ${line.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Totals Footer */}
                <div className="border-t border-[#e2e7e5] bg-[#f7f9f8] px-6 py-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="no-print flex items-center gap-3">
                      <div className="flex-1">
                        <label
                          htmlFor="est-margin"
                          className="block text-[11px] font-medium text-[#61736d]"
                        >
                          هامش ربح / احتياط (%)
                        </label>
                        <input
                          id="est-margin"
                          type="number"
                          step="any"
                          min="0"
                          value={marginPercent}
                          onChange={(e) => setMarginPercent(e.target.value)}
                          className="input-field mt-1 w-full px-3 py-2 font-mono text-xs tabular-nums"
                        />
                      </div>
                      <div className="flex-1">
                        <label
                          htmlFor="est-discount"
                          className="block text-[11px] font-medium text-[#61736d]"
                        >
                          تخفيض ({currency})
                        </label>
                        <input
                          id="est-discount"
                          type="number"
                          step="any"
                          min="0"
                          value={discountAmount}
                          onChange={(e) => setDiscountAmount(e.target.value)}
                          className="input-field mt-1 w-full px-3 py-2 font-mono text-xs tabular-nums"
                        />
                      </div>
                    </div>

                    <dl className="space-y-2 text-sm sm:mr-auto sm:w-64">
                      <div className="flex items-center justify-between text-[#556661]">
                        <dt>المجموع الجزئي</dt>
                        <dd className="font-mono tabular-nums">
                          {formatCurrency(subtotal, currency)}
                        </dd>
                      </div>
                      {Number(marginPercent) > 0 && (
                        <div className="flex items-center justify-between text-[#556661]">
                          <dt>هامش الربح ({marginPercent}%)</dt>
                          <dd className="font-mono tabular-nums">
                            + {formatCurrency(marginValue, currency)}
                          </dd>
                        </div>
                      )}
                      {Number(discountAmount) > 0 && (
                        <div className="flex items-center justify-between text-[#556661]">
                          <dt>التخفيض</dt>
                          <dd className="font-mono tabular-nums">
                            - {formatCurrency(Number(discountAmount), currency)}
                          </dd>
                        </div>
                      )}
                      <div className="flex items-center justify-between border-t border-[#d7dfdc] pt-2.5 text-base font-semibold text-[#0e1b18]">
                        <dt>الثمن التقديري النهائي</dt>
                        <dd className="font-mono text-[#0f4f46] tabular-nums">
                          {formatCurrency(total, currency)}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {/* Price Catalog Sub-view */}
      {subTab === 'catalog' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <section className="surface-card p-6">
            <h3 className="font-display text-base font-semibold text-[#0e1b18]">
              إضافة بند جديد للدليل
            </h3>
            <p className="mt-1 text-xs text-[#61736d]">
              حدّد ثمن الوحدة لكل خدمة أو مادة لاستخدامها بسرعة في التقديرات
            </p>
            <form onSubmit={handleAddCatalogItem} className="mt-5 space-y-4">
              {catError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {catError}
                </div>
              )}
              <div>
                <label htmlFor="cat-name" className="block text-xs font-medium text-[#3b4d48]">
                  اسم البند أو الخدمة *
                </label>
                <input
                  id="cat-name"
                  type="text"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="مثال: صباغة مائية داخلية"
                  className="input-field mt-1.5 w-full px-3.5 py-2.5 text-sm placeholder:text-[#8ea09a]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cat-unit" className="block text-xs font-medium text-[#3b4d48]">
                    وحدة القياس
                  </label>
                  <select
                    id="cat-unit"
                    value={catUnit}
                    onChange={(e) => setCatUnit(e.target.value)}
                    className="input-field mt-1.5 w-full px-3 py-2.5 text-sm"
                  >
                    {ITEM_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="cat-category" className="block text-xs font-medium text-[#3b4d48]">
                    التصنيف
                  </label>
                  <input
                    id="cat-category"
                    type="text"
                    value={catCategory}
                    onChange={(e) => setCatCategory(e.target.value)}
                    placeholder="مثال: صباغة"
                    className="input-field mt-1.5 w-full px-3 py-2.5 text-sm placeholder:text-[#8ea09a]"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="cat-price" className="block text-xs font-medium text-[#3b4d48]">
                  ثمن الوحدة ({currency}) *
                </label>
                <input
                  id="cat-price"
                  type="number"
                  step="any"
                  min="0"
                  value={catPrice}
                  onChange={(e) => setCatPrice(e.target.value)}
                  placeholder="0"
                  className="input-field mt-1.5 w-full px-3.5 py-2.5 font-mono text-sm tabular-nums"
                />
              </div>
              <button
                type="submit"
                className="btn-primary inline-flex w-full items-center justify-center gap-2 whitespace-nowrap px-4 py-2.5 text-sm font-medium"
              >
                <Plus className="h-4 w-4" />
                حفظ البند في الدليل
              </button>
            </form>
          </section>

          <section className="surface-card overflow-hidden lg:col-span-2">
            <div className="border-b border-[#e9eeec] px-6 py-5">
              <h3 className="font-display text-base font-semibold text-[#0e1b18]">
                بنود دليل الأسعار
              </h3>
            </div>
            {priceCatalog.length === 0 ? (
              <p className="px-6 py-20 text-center text-sm text-[#61736d]">
                لم تتم إضافة بنود أسعار بعد. ابدأ بإضافة خدماتك وموادك الأساسية من النموذج.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[500px] text-right text-sm">
                  <thead className="border-b border-[#e9eeec] bg-[#f7f9f8] text-xs font-medium text-[#61736d]">
                    <tr>
                      <th className="px-6 py-3.5">البند</th>
                      <th className="px-4 py-3.5">الوحدة</th>
                      <th className="px-4 py-3.5">ثمن الوحدة ({currency})</th>
                      <th className="px-6 py-3.5 text-left">حذف</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f0f3f2]">
                    {priceCatalog.map((item) => (
                      <tr key={item.id} className="transition-colors hover:bg-[#f9fbfa]">
                        <td className="px-6 py-4">
                          <p className="font-medium text-[#0e1b18]">{item.name}</p>
                          <p className="text-xs text-[#61736d]">{item.category}</p>
                        </td>
                        <td className="px-4 py-4 text-[#556661]">{item.unit}</td>
                        <td className="px-4 py-4">
                          <input
                            type="number"
                            step="any"
                            min="0"
                            aria-label={`سعر ${item.name}`}
                            value={item.unitPrice}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              if (Number.isFinite(val) && val >= 0) {
                                onUpdatePriceItem(item.id, val);
                              }
                            }}
                            className="input-field w-28 px-2.5 py-1.5 font-mono text-sm tabular-nums"
                          />
                        </td>
                        <td className="px-6 py-4 text-left">
                          <button
                            type="button"
                            onClick={() => onDeletePriceItem(item)}
                            className="rounded-lg p-1.5 text-[#7a8d87] transition-colors hover:bg-red-50 hover:text-red-700"
                            aria-label={`حذف ${item.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Saved Estimations Sub-view */}
      {subTab === 'history' && (
        <section className="surface-card overflow-hidden">
          <div className="border-b border-[#e9eeec] px-6 py-5">
            <h3 className="font-display text-base font-semibold text-[#0e1b18]">
              التقديرات المحفوظة
            </h3>
          </div>
          {estimations.length === 0 ? (
            <p className="px-6 py-20 text-center text-sm text-[#61736d]">
              لا توجد تقديرات محفوظة في السجل حالياً.
            </p>
          ) : (
            <div className="divide-y divide-[#f0f3f2]">
              {estimations.map((est) => (
                <div
                  key={est.id}
                  className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-medium text-[#0e1b18]">{est.title}</p>
                    <p className="mt-0.5 text-xs text-[#61736d]">
                      {est.client || 'عميل غير محدد'}
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono tabular-nums">{formatDate(est.createdAt)}</span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span className="tabular-nums">{est.lines.length} بنود</span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-base font-semibold text-[#0f4f46] tabular-nums">
                      {formatCurrency(est.total, currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleLoadSaved(est)}
                      className="btn-secondary whitespace-nowrap px-3.5 py-1.5 text-xs font-medium"
                    >
                      فتح في الحاسبة
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onConvertToWorkshop({
                          name: est.title,
                          client: est.client,
                          price: Number(est.total.toFixed(2)),
                          notes: est.lines
                            .map((l) => `- ${l.name}: ${l.quantity} ${l.unit}`)
                            .join('\n'),
                        })
                      }
                      className="btn-primary whitespace-nowrap px-3.5 py-1.5 text-xs font-medium"
                    >
                      تحويل إلى ورش
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEstimation(est)}
                      className="rounded-lg p-1.5 text-[#7a8d87] transition-colors hover:bg-red-50 hover:text-red-700"
                      aria-label={`حذف تقدير ${est.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
