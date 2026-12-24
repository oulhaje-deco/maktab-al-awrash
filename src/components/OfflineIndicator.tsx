import {WifiOff} from 'lucide-react';
import {useEffect, useState} from 'react';

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border border-[#e2e7e5] bg-[#0e1b18] px-4 py-2.5 text-xs font-medium text-white shadow-lg"
      role="status"
      aria-live="polite"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-[#F97316]" />
      <span>وضع بدون إنترنت — يتم استخدام البيانات المحفوظة.</span>
    </div>
  );
}
