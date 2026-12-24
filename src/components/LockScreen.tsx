import {Eye, EyeOff, Lock} from 'lucide-react';
import {useState, type FormEvent} from 'react';
import type {LockConfig} from '../types';
import {verifyPasscode} from '../utils/storage';

interface LockScreenProps {
  businessName: string;
  lock: LockConfig;
  onUnlock: () => void;
}

const VAULT_IMAGE = '/src/assets/images/orash_vault_panel_1798122596822.jpg';

export function LockScreen({businessName, lock, onUnlock}: LockScreenProps) {
  const [passcode, setPasscode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!passcode) {
      setError('يرجى إدخال كلمة المرور أو الرمز السري.');
      return;
    }
    setChecking(true);
    setError('');
    try {
      const ok = await verifyPasscode(passcode, lock.salt, lock.hash);
      if (ok) {
        setPasscode('');
        onUnlock();
      } else {
        setError('كلمة المرور غير صحيحة. يرجى المحاولة مرة أخرى.');
      }
    } catch {
      setError('تعذّر التحقق من الرمز السري. حاول مجدداً.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f3f5f4] p-4 sm:p-8">
      <div className="grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-2xl border border-[#e2e7e5] bg-white shadow-[0_20px_50px_-24px_rgba(14,27,24,0.18)] md:grid-cols-2">
        {/* Form Side */}
        <div className="flex flex-col justify-center p-8 sm:p-12">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0e1b18] text-[#d2b47d]">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-[#0e1b18]">{businessName}</h1>
              <p className="text-xs text-[#61736d]">وصول محمي برمز سري</p>
            </div>
          </div>

          <div className="mt-10">
            <h2 className="font-display text-2xl font-semibold text-[#0e1b18]">
              مرحباً بعودتك
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#556661]">
              التطبيق مقفل للحفاظ على سرية حسابات الأوراش ونسب الشراكة. أدخل الرمز السري
              للمتابعة.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div>
              <label
                htmlFor="unlock-passcode"
                className="mb-1.5 block text-xs font-medium text-[#3b4d48]"
              >
                الرمز السري أو كلمة المرور
              </label>
              <div className="relative">
                <input
                  id="unlock-passcode"
                  type={showPassword ? 'text' : 'password'}
                  value={passcode}
                  onChange={(e) => {
                    setPasscode(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="أدخل كلمة المرور"
                  className="input-field w-full py-3 pr-4 pl-11 text-sm tracking-widest placeholder:tracking-normal placeholder:text-[#8ea09a]"
                  autoFocus
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#7a8d87] transition-colors hover:text-[#0e1b18]"
                  aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-xs font-medium text-red-700" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={checking}
              className="btn-primary mt-2 w-full px-4 py-3 text-sm font-medium disabled:opacity-60"
            >
              {checking ? 'جارٍ التحقق...' : 'فتح التطبيق'}
            </button>
          </form>
        </div>

        {/* Architectural Visual Side */}
        <div className="relative hidden min-h-[460px] bg-gradient-to-br from-[#0e1b18] via-[#152924] to-[#0b1513] md:block">
          <img
            src={VAULT_IMAGE}
            alt="تفاصيل معمارية داكنة بخطوط نحاسية هادئة"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0e1b18]/85 via-[#0e1b18]/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-8 text-white">
            <div className="mb-3 h-px w-10 bg-[#d2b47d]" aria-hidden="true" />
            <p className="font-display text-lg font-medium leading-snug text-white">
              دقة في الحسابات، ووضوح في كل ورش.
            </p>
            <p className="mt-1.5 text-xs text-white/75">
              بياناتك محفوظة محلياً ومشفرة على هذا الجهاز.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
