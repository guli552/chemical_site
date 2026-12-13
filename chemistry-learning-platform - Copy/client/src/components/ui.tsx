import { Eye, EyeOff, FlaskConical, Inbox, Loader2, LucideIcon } from 'lucide-react';
import { InputHTMLAttributes, ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';

export function Logo({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const { t } = useTranslation();
  const big = size === 'lg';
  return (
    <div className="flex items-center gap-3">
      <div className={`flex items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 via-violet-500 to-cyan-400 text-white shadow-lg shadow-violet-500/30 ${big ? 'h-12 w-12' : 'h-10 w-10'}`}>
        <FlaskConical className={big ? 'h-6 w-6' : 'h-5 w-5'} />
      </div>
      <div className="leading-tight">
        <div className={`font-extrabold tracking-tight text-slate-900 dark:text-white ${big ? 'text-xl' : 'text-lg'}`}>{t('app.name')}</div>
        <div className="text-xs text-slate-500 dark:text-slate-400">{t('app.tagline')}</div>
      </div>
    </div>
  );
}

export const Spinner = ({ className = 'h-5 w-5' }: { className?: string }) => <Loader2 className={`animate-spin ${className}`} />;

export function PageLoader() {
  return <div className="flex min-h-[40vh] items-center justify-center text-violet-500"><Spinner className="h-8 w-8" /></div>;
}

export function EmptyState({ icon: Icon = Inbox, title, text, action }: { icon?: LucideIcon; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/15 to-cyan-400/15 text-violet-500 dark:text-cyan-300">
        <Icon className="h-8 w-8" />
      </div>
      <h3 className="text-base font-semibold">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

const tones = {
  violet: 'from-violet-500/15 to-violet-500/5 text-violet-600 dark:text-violet-300',
  cyan: 'from-cyan-500/15 to-cyan-500/5 text-cyan-600 dark:text-cyan-300',
  teal: 'from-teal-500/15 to-teal-500/5 text-teal-600 dark:text-teal-300',
  amber: 'from-amber-500/15 to-amber-500/5 text-amber-600 dark:text-amber-300',
};
export function StatCard({ icon: Icon, label, value, hint, tone = 'violet' }: { icon: LucideIcon; label: string; value: ReactNode; hint?: string; tone?: keyof typeof tones }) {
  return (
    <div className="card flex items-start gap-4 p-5">
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${tones[tone]}`}><Icon className="h-6 w-6" /></div>
      <div className="min-w-0">
        <div className="text-sm text-slate-500 dark:text-slate-400">{label}</div>
        <div className="text-2xl font-bold text-slate-900 dark:text-white">{value}</div>
        {hint && <div className="text-xs text-slate-500 dark:text-slate-400">{hint}</div>}
      </div>
    </div>
  );
}

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {error ? <p className="mt-1.5 text-xs font-medium text-rose-500">{error}</p> : hint ? <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{hint}</p> : null}
    </div>
  );
}

export function PasswordInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const { t } = useTranslation();
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={show ? 'text' : 'password'} className="input pr-11" />
      <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-1.5 top-1/2 -translate-y-1/2 btn-icon"
        aria-label={show ? t('auth.hidePassword') : t('auth.showPassword')} title={show ? t('auth.hidePassword') : t('auth.showPassword')}>
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

export const Alert = ({ children }: { children: ReactNode }) => (
  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">{children}</div>
);
