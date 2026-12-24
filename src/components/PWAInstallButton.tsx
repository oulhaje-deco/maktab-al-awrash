import {Download, MoreVertical, PlusSquare, Share, Smartphone, WifiOff, X} from 'lucide-react';
import {useEffect, useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';

type DeviceTab = 'android' | 'iphone';

export function PWAInstallButton() {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [open, setOpen] = useState(false);
  const [activeDevice, setActiveDevice] = useState<DeviceTab>('android');

  useEffect(() => {
    if (isIOS) setActiveDevice('iphone');
  }, [isIOS]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (isInstalled) {
    return null;
  }

  const handleNativeInstall = async () => {
    const accepted = await install();
    if (accepted) {
      setOpen(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-secondary inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-2 text-xs font-medium sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm"
      >
        <Smartphone className="h-4 w-4 shrink-0 text-[#F97316]" />
        <span>تحميل التطبيق على الهاتف</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e1b18]/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-2xl border border-[#e2e7e5] bg-white shadow-[0_24px_50px_-20px_rgba(14,27,24,0.25)]"
            onClick={(event) => event.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#eef2f0] px-6 py-5">
              <div className="flex items-center gap-3.5">
                <img
                  src="/pwa-192x192.png"
                  alt="أيقونة تطبيق STE BELHAJ - مكتب الأوراش"
                  className="h-12 w-12 shrink-0 rounded-xl shadow-sm"
                />
                <div>
                  <h2
                    id="pwa-install-title"
                    className="font-display text-base font-semibold text-[#0e1b18]"
                  >
                    STE BELHAJ - مكتب الأوراش
                  </h2>
                  <p className="mt-0.5 text-xs text-[#61736d]">
                    ثبّت التطبيق على هاتفك للوصول السريع
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-[#7a8d87] transition-colors hover:bg-[#f3f5f4] hover:text-[#0e1b18]"
                aria-label="إغلاق"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5 px-6 py-5">
              {/* Direct 1-tap install when browser supports beforeinstallprompt */}
              {isInstallable && (
                <button
                  type="button"
                  onClick={handleNativeInstall}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#F97316] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#ea580c]"
                >
                  <Download className="h-4 w-4" />
                  <span>تثبيت التطبيق الآن مباشرة</span>
                </button>
              )}

              {/* Platform Switcher */}
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#e6ebe9] p-1">
                <button
                  type="button"
                  onClick={() => setActiveDevice('android')}
                  className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                    activeDevice === 'android'
                      ? 'bg-white text-[#0e1b18] shadow-[0_1px_2px_rgba(14,27,24,0.06)]'
                      : 'text-[#556661] hover:text-[#0e1b18]'
                  }`}
                >
                  Android (أندرويد)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDevice('iphone')}
                  className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                    activeDevice === 'iphone'
                      ? 'bg-white text-[#0e1b18] shadow-[0_1px_2px_rgba(14,27,24,0.06)]'
                      : 'text-[#556661] hover:text-[#0e1b18]'
                  }`}
                >
                  iPhone (آيفون)
                </button>
              </div>

              {/* Instructions */}
              {activeDevice === 'android' ? (
                <ol className="space-y-3 text-sm text-[#3b4d48]">
                  <li className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#fff7ed] font-mono text-xs font-semibold text-[#ea580c]">
                      1
                    </span>
                    <p className="leading-relaxed">
                      افتح التطبيق باستخدام متصفح <strong>Google Chrome</strong>.
                    </p>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#fff7ed] font-mono text-xs font-semibold text-[#ea580c]">
                      2
                    </span>
                    <p className="leading-relaxed">
                      اضغط على قائمة النقاط الثلاث{' '}
                      <MoreVertical className="mx-0.5 inline h-4 w-4 text-[#61736d]" /> في أعلى
                      المتصفح.
                    </p>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#fff7ed] font-mono text-xs font-semibold text-[#ea580c]">
                      3
                    </span>
                    <p className="leading-relaxed">
                      اختر <strong>«تثبيت التطبيق»</strong> أو{' '}
                      <strong>«إضافة إلى الشاشة الرئيسية»</strong> ثم أكد التثبيت.
                    </p>
                  </li>
                </ol>
              ) : (
                <ol className="space-y-3 text-sm text-[#3b4d48]">
                  <li className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#fff7ed] font-mono text-xs font-semibold text-[#ea580c]">
                      1
                    </span>
                    <p className="leading-relaxed">
                      افتح التطبيق باستخدام متصفح <strong>Safari</strong> على آيفون أو آيباد.
                    </p>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#fff7ed] font-mono text-xs font-semibold text-[#ea580c]">
                      2
                    </span>
                    <p className="leading-relaxed">
                      اضغط على زر المشاركة{' '}
                      <Share className="mx-0.5 inline h-4 w-4 text-[#61736d]" /> في أسفل الشاشة.
                    </p>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#fff7ed] font-mono text-xs font-semibold text-[#ea580c]">
                      3
                    </span>
                    <p className="leading-relaxed">
                      مرّر للأسفل واختر{' '}
                      <strong>«إضافة إلى الصفحة الرئيسية»</strong>{' '}
                      <PlusSquare className="mx-0.5 inline h-4 w-4 text-[#61736d]" /> ثم اضغط{' '}
                      <strong>«إضافة»</strong>.
                    </p>
                  </li>
                </ol>
              )}

              {/* Offline note */}
              <div className="flex items-center gap-2.5 border-t border-[#eef2f0] pt-4 text-xs text-[#61736d]">
                <WifiOff className="h-4 w-4 shrink-0 text-[#0f4f46]" />
                <span>يعمل التطبيق بدون إنترنت تلقائياً بعد أول تحميل.</span>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="btn-primary w-full px-4 py-2.5 text-sm font-medium"
              >
                حسناً
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
