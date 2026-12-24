import {
  Calculator,
  FolderPlus,
  LayoutDashboard,
  Layers,
  Lock,
  Menu,
  Shield,
  Users,
  X,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {BackupSecurityView} from './components/BackupSecurityView';
import {ConfirmModal} from './components/ConfirmModal';
import {DashboardView} from './components/DashboardView';
import {EstimationView} from './components/EstimationView';
import {LockScreen} from './components/LockScreen';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PartnershipView} from './components/PartnershipView';
import {PWAInstallButton} from './components/PWAInstallButton';
import {Toast, type ToastMessage} from './components/Toast';
import {WorkshopDetailDrawer} from './components/WorkshopDetailDrawer';
import {WorkshopFormModal} from './components/WorkshopFormModal';
import {WorkshopsView} from './components/WorkshopsView';
import type {
  ActiveTab,
  AppState,
  BackupPayload,
  Expense,
  LockConfig,
  Orash,
  OrashStatus,
  Partner,
  PriceItem,
  SavedEstimation,
} from './types';
import {generateId, getTodayISO} from './utils/calculations';
import {buildSampleDataset} from './utils/sampleData';
import {DEFAULT_APP_STATE, loadAppState, saveAppState} from './utils/storage';

const NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  title: string;
  icon: typeof LayoutDashboard;
}> = [
  {id: 'dashboard', label: 'لوحة المتابعة', title: 'لوحة المتابعة', icon: LayoutDashboard},
  {id: 'workshops', label: 'الأوراش', title: 'تتبع الأوراش والمصاريف', icon: Layers},
  {id: 'partnership', label: 'الشراكة', title: 'إدارة الشراكة وتوزيع الأرباح', icon: Users},
  {id: 'estimation', label: 'تقدير الأثمنة', title: 'تقييم وتقدير ثمن الورشة', icon: Calculator},
  {id: 'backup', label: 'النسخ والقفل', title: 'النسخ الاحتياطي وقفل التطبيق', icon: Shield},
];

interface ConfirmState {
  title: string;
  description: string;
  confirmLabel: string;
  destructive: boolean;
  onConfirm: () => void;
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [isLocked, setIsLocked] = useState<boolean>(() => {
    const initial = loadAppState();
    return initial.settings.lock.enabled && initial.settings.lock.autoLockOnReload;
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Workshop modals & drawer
  const [formOpen, setFormOpen] = useState(false);
  const [editingWorkshop, setEditingWorkshop] = useState<Orash | null>(null);
  const [workshopPrefill, setWorkshopPrefill] = useState<{
    name?: string;
    client?: string;
    price?: number;
    notes?: string;
  } | null>(null);
  const [selectedWorkshopId, setSelectedWorkshopId] = useState<string | null>(null);

  // Confirmation modal & toast
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const notify = useCallback((text: string, tone: 'success' | 'error' = 'success') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({id: generateId(), text, tone});
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3600);
  }, []);

  const selectedWorkshop = useMemo(
    () => state.workshops.find((w) => w.id === selectedWorkshopId) || null,
    [state.workshops, selectedWorkshopId],
  );

  const activeNav = NAV_ITEMS.find((item) => item.id === activeTab) || NAV_ITEMS[0];

  const openNewWorkshopModal = (prefill?: {
    name?: string;
    client?: string;
    price?: number;
    notes?: string;
  }) => {
    setEditingWorkshop(null);
    setWorkshopPrefill(prefill || null);
    setFormOpen(true);
  };

  const handleSaveWorkshop = (data: {
    id?: string;
    name: string;
    client: string;
    startDate: string;
    endDate: string;
    price: number;
    status: OrashStatus;
    notes: string;
  }) => {
    if (data.id) {
      setState((prev) => ({
        ...prev,
        workshops: prev.workshops.map((w) =>
          w.id === data.id
            ? {
                ...w,
                name: data.name,
                client: data.client,
                startDate: data.startDate,
                endDate: data.endDate,
                price: data.price,
                status: data.status,
                notes: data.notes,
              }
            : w,
        ),
      }));
      notify('تم تحديث بيانات الورش بنجاح.');
    } else {
      const created: Orash = {
        id: generateId(),
        name: data.name,
        client: data.client,
        startDate: data.startDate || getTodayISO(),
        endDate: data.endDate,
        price: data.price,
        status: data.status,
        notes: data.notes,
        expenses: [],
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        workshops: [created, ...prev.workshops],
      }));
      setSelectedWorkshopId(created.id);
      setActiveTab('workshops');
      notify('تمت إضافة الورش الجديد بنجاح.');
    }
    setFormOpen(false);
    setEditingWorkshop(null);
    setWorkshopPrefill(null);
  };

  const handleDeleteWorkshop = (workshop: Orash) => {
    setConfirmState({
      title: 'حذف الورش',
      description: `هل أنت متأكد من حذف ورش "${workshop.name}" وجميع مصاريفه المسجلة؟ لا يمكن التراجع عن هذا الإجراء.`,
      confirmLabel: 'حذف الورش',
      destructive: true,
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          workshops: prev.workshops.filter((w) => w.id !== workshop.id),
        }));
        if (selectedWorkshopId === workshop.id) setSelectedWorkshopId(null);
        setConfirmState(null);
        notify('تم حذف الورش.');
      },
    });
  };

  const handleWorkshopStatusChange = (workshopId: string, status: OrashStatus) => {
    setState((prev) => ({
      ...prev,
      workshops: prev.workshops.map((w) => (w.id === workshopId ? {...w, status} : w)),
    }));
  };

  const handleAddExpense = (workshopId: string, expense: Omit<Expense, 'id'>) => {
    const newExpense: Expense = {...expense, id: generateId()};
    setState((prev) => ({
      ...prev,
      workshops: prev.workshops.map((w) =>
        w.id === workshopId ? {...w, expenses: [newExpense, ...w.expenses]} : w,
      ),
    }));
    notify('تم تسجيل المصروف وتحديث صافي الربح.');
  };

  const handleDeleteExpense = (workshopId: string, expenseId: string) => {
    setState((prev) => ({
      ...prev,
      workshops: prev.workshops.map((w) =>
        w.id === workshopId
          ? {...w, expenses: w.expenses.filter((e) => e.id !== expenseId)}
          : w,
      ),
    }));
    notify('تم حذف المصروف.');
  };

  // Partners handlers
  const handleAddPartner = (name: string, role: string, ratio: number) => {
    const created: Partner = {id: generateId(), name, role, ratio};
    setState((prev) => ({...prev, partners: [...prev.partners, created]}));
    notify('تمت إضافة الشريك.');
  };

  const handleUpdatePartnerRatio = (id: string, ratio: number) => {
    setState((prev) => ({
      ...prev,
      partners: prev.partners.map((p) => (p.id === id ? {...p, ratio} : p)),
    }));
  };

  const handleUpdatePartnerDetails = (id: string, name: string, role: string) => {
    setState((prev) => ({
      ...prev,
      partners: prev.partners.map((p) => (p.id === id ? {...p, name, role} : p)),
    }));
  };

  const handleReplaceRatios = (updates: Array<{id: string; ratio: number}>) => {
    const map = new Map(updates.map((u) => [u.id, u.ratio]));
    setState((prev) => ({
      ...prev,
      partners: prev.partners.map((p) => (map.has(p.id) ? {...p, ratio: map.get(p.id)!} : p)),
    }));
    notify('تم تحديث نسب الشراكة إلى 100%.');
  };

  const handleDeletePartner = (partner: Partner) => {
    setConfirmState({
      title: 'حذف الشريك',
      description: `هل تريد إزالة الشريك "${partner.name}" من قائمة الشراكة؟`,
      confirmLabel: 'حذف',
      destructive: true,
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          partners: prev.partners.filter((p) => p.id !== partner.id),
        }));
        setConfirmState(null);
        notify('تم حذف الشريك.');
      },
    });
  };

  // Estimation & Catalog handlers
  const handleAddPriceItem = (item: Omit<PriceItem, 'id'>) => {
    setState((prev) => ({
      ...prev,
      priceCatalog: [{...item, id: generateId()}, ...prev.priceCatalog],
    }));
    notify('تمت إضافة البند إلى دليل الأسعار.');
  };

  const handleUpdatePriceItem = (id: string, unitPrice: number) => {
    setState((prev) => ({
      ...prev,
      priceCatalog: prev.priceCatalog.map((item) =>
        item.id === id ? {...item, unitPrice} : item,
      ),
    }));
  };

  const handleDeletePriceItem = (item: PriceItem) => {
    setConfirmState({
      title: 'حذف بند السعر',
      description: `هل تريد حذف "${item.name}" من دليل الأسعار؟`,
      confirmLabel: 'حذف',
      destructive: true,
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          priceCatalog: prev.priceCatalog.filter((p) => p.id !== item.id),
        }));
        setConfirmState(null);
        notify('تم حذف البند من الدليل.');
      },
    });
  };

  const handleSaveEstimation = (estimation: SavedEstimation) => {
    setState((prev) => ({
      ...prev,
      estimations: [estimation, ...prev.estimations],
    }));
    notify('تم حفظ التقدير في السجل.');
  };

  const handleDeleteEstimation = (estimation: SavedEstimation) => {
    setConfirmState({
      title: 'حذف التقدير',
      description: `هل تريد حذف تقدير "${estimation.title}" من السجل؟`,
      confirmLabel: 'حذف',
      destructive: true,
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          estimations: prev.estimations.filter((e) => e.id !== estimation.id),
        }));
        setConfirmState(null);
        notify('تم حذف التقدير.');
      },
    });
  };

  // Backup, Settings, Lock handlers
  const handleRestoreBackup = (payload: BackupPayload) => {
    setState((prev) => ({
      workshops: payload.data.workshops,
      partners: payload.data.partners,
      priceCatalog: payload.data.priceCatalog,
      estimations: payload.data.estimations,
      settings: {
        businessName: payload.data.settings?.businessName || prev.settings.businessName,
        currency: payload.data.settings?.currency || prev.settings.currency,
        lock: prev.settings.lock,
      },
    }));
    setSelectedWorkshopId(null);
    notify('تمت استعادة النسخة الاحتياطية بنجاح.');
  };

  const handleUpdateSettings = (updates: {businessName?: string; currency?: string}) => {
    setState((prev) => ({
      ...prev,
      settings: {...prev.settings, ...updates},
    }));
  };

  const handleUpdateLock = (lock: LockConfig) => {
    setState((prev) => ({
      ...prev,
      settings: {...prev.settings, lock},
    }));
  };

  const handleQuickLock = () => {
    if (state.settings.lock.enabled) {
      setIsLocked(true);
      setMobileMenuOpen(false);
    } else {
      setActiveTab('backup');
      setMobileMenuOpen(false);
      notify('عيّن كلمة مرور أولاً لتفعيل قفل التطبيق.', 'error');
    }
  };

  const handleLoadSample = () => {
    const sample = buildSampleDataset();
    setState((prev) => ({
      ...prev,
      workshops: sample.workshops,
      partners: sample.partners,
      priceCatalog: sample.priceCatalog,
      estimations: sample.estimations,
    }));
    notify('تم تحميل أمثلة جاهزة لتجربة جميع الميزات.');
  };

  const handleRequestResetAll = () => {
    setConfirmState({
      title: 'مسح جميع البيانات',
      description:
        'سيتم حذف جميع الأوراش والمصاريف والشركاء ودليل الأسعار والتقديرات نهائياً من هذا المتصفح. هل أنت متأكد من المتابعة؟',
      confirmLabel: 'مسح نهائي',
      destructive: true,
      onConfirm: () => {
        setState((prev) => ({
          ...DEFAULT_APP_STATE,
          settings: {
            ...DEFAULT_APP_STATE.settings,
            businessName: prev.settings.businessName,
            currency: prev.settings.currency,
          },
        }));
        setIsLocked(false);
        setSelectedWorkshopId(null);
        setConfirmState(null);
        notify('تم مسح جميع البيانات المحلية.');
      },
    });
  };

  if (isLocked && state.settings.lock.enabled) {
    return (
      <LockScreen
        businessName={state.settings.businessName}
        lock={state.settings.lock}
        onUnlock={() => setIsLocked(false)}
      />
    );
  }

  return (
    <div className="flex min-h-screen bg-[#f3f5f4] text-[#0e1b18]">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#0e1b18]/50 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Deep Obsidian Architectural Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 right-0 z-40 flex w-[264px] shrink-0 flex-col bg-[#0e1b18] text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex h-[72px] items-center justify-between border-b border-white/[0.08] px-6">
          <div className="flex min-w-0 items-center gap-3">
            <svg
              width="30"
              height="30"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect
                x="3"
                y="3"
                width="26"
                height="26"
                rx="7"
                stroke="#d2b47d"
                strokeWidth="1.5"
              />
              <path
                d="M10 22V12.5L16 8.5L22 12.5V22"
                stroke="#f8faf9"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M10 17H22" stroke="#d2b47d" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <span className="truncate font-display text-lg font-semibold tracking-tight text-white">
              {state.settings.businessName}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="إغلاق القائمة"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3.5 py-6" aria-label="التنقل الرئيسي">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 whitespace-nowrap rounded-xl px-4 py-3 text-sm font-medium transition-colors duration-150 ${
                  active
                    ? 'bg-white/[0.11] text-white'
                    : 'text-[#a3b5af] hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                    active ? 'text-[#d2b47d]' : 'text-[#738a82]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/[0.08] p-3.5">
          <button
            type="button"
            onClick={handleQuickLock}
            className="flex w-full items-center gap-3 whitespace-nowrap rounded-xl px-4 py-3 text-sm font-medium text-[#a3b5af] transition-colors duration-150 hover:bg-white/[0.05] hover:text-white"
          >
            <Lock className="h-[18px] w-[18px] shrink-0 text-[#d2b47d]" />
            <span>{state.settings.lock.enabled ? 'قفل التطبيق' : 'تفعيل القفل'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="no-print sticky top-0 z-20 flex h-[72px] items-center justify-between gap-4 border-b border-[#e2e7e5] bg-white/95 px-4 backdrop-blur sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-xl p-2 text-[#445650] hover:bg-[#f3f5f4] lg:hidden"
              aria-label="فتح القائمة"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate font-display text-base font-semibold text-[#0e1b18] sm:text-xl">
              {activeNav.title}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => openNewWorkshopModal()}
              className="btn-primary inline-flex shrink-0 items-center gap-2 whitespace-nowrap px-4 py-2.5 text-xs font-medium sm:px-5 sm:text-sm"
            >
              <FolderPlus className="h-4 w-4" />
              <span>ورش جديد</span>
            </button>
          </div>
        </header>

        {/* Active View */}
        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-7 sm:px-8 sm:py-9">
          {activeTab === 'dashboard' && (
            <DashboardView
              workshops={state.workshops}
              partners={state.partners}
              estimationsCount={state.estimations.length}
              currency={state.settings.currency}
              onAddWorkshop={() => openNewWorkshopModal()}
              onSelectWorkshop={(id) => setSelectedWorkshopId(id)}
              onNavigate={setActiveTab}
              onLoadSample={handleLoadSample}
            />
          )}

          {activeTab === 'workshops' && (
            <WorkshopsView
              workshops={state.workshops}
              currency={state.settings.currency}
              onAddWorkshop={() => openNewWorkshopModal()}
              onSelectWorkshop={(id) => setSelectedWorkshopId(id)}
              onEditWorkshop={(w) => {
                setEditingWorkshop(w);
                setWorkshopPrefill(null);
                setFormOpen(true);
              }}
              onDeleteWorkshop={handleDeleteWorkshop}
              onLoadSample={handleLoadSample}
            />
          )}

          {activeTab === 'partnership' && (
            <PartnershipView
              partners={state.partners}
              workshops={state.workshops}
              currency={state.settings.currency}
              onAddPartner={handleAddPartner}
              onUpdatePartnerRatio={handleUpdatePartnerRatio}
              onUpdatePartnerDetails={handleUpdatePartnerDetails}
              onDeletePartner={handleDeletePartner}
              onReplaceRatios={handleReplaceRatios}
            />
          )}

          {activeTab === 'estimation' && (
            <EstimationView
              priceCatalog={state.priceCatalog}
              estimations={state.estimations}
              currency={state.settings.currency}
              businessName={state.settings.businessName}
              onAddPriceItem={handleAddPriceItem}
              onUpdatePriceItem={handleUpdatePriceItem}
              onDeletePriceItem={handleDeletePriceItem}
              onSaveEstimation={handleSaveEstimation}
              onDeleteEstimation={handleDeleteEstimation}
              onConvertToWorkshop={(prefill) => openNewWorkshopModal(prefill)}
            />
          )}

          {activeTab === 'backup' && (
            <BackupSecurityView
              state={state}
              onRestoreBackup={handleRestoreBackup}
              onUpdateSettings={handleUpdateSettings}
              onUpdateLock={handleUpdateLock}
              onLockNow={handleQuickLock}
              onRequestResetAll={handleRequestResetAll}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Modals & Drawers */}
      <WorkshopFormModal
        open={formOpen}
        initialWorkshop={editingWorkshop}
        prefill={workshopPrefill}
        currency={state.settings.currency}
        onSave={handleSaveWorkshop}
        onClose={() => {
          setFormOpen(false);
          setEditingWorkshop(null);
          setWorkshopPrefill(null);
        }}
      />

      <WorkshopDetailDrawer
        workshop={selectedWorkshop}
        currency={state.settings.currency}
        onClose={() => setSelectedWorkshopId(null)}
        onEdit={(w) => {
          setEditingWorkshop(w);
          setWorkshopPrefill(null);
          setFormOpen(true);
        }}
        onDelete={handleDeleteWorkshop}
        onStatusChange={handleWorkshopStatusChange}
        onAddExpense={handleAddExpense}
        onDeleteExpense={handleDeleteExpense}
      />

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel}
        destructive={confirmState?.destructive}
        onConfirm={() => confirmState?.onConfirm()}
        onCancel={() => setConfirmState(null)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
      <OfflineIndicator />
    </div>
  );
}
