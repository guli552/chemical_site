import { LogIn } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Field, PasswordInput, Spinner } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useErrorText } from '../hooks/useErrorText';
import AuthLayout from '../layouts/AuthLayout';

export default function Login() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const nav = useNavigate();
  const err = useErrorText();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) return setError(t('errors.required'));
    setBusy(true); setError('');
    try {
      const u = await login(identifier.trim(), password, remember);
      nav(u.role === 'ADMIN' ? '/admin' : '/dashboard', { replace: true });
    } catch (ex) { setError(err.text(ex)); } finally { setBusy(false); }
  };

  return (
    <AuthLayout>
      <h1 className="text-3xl font-extrabold">{t('auth.loginTitle')}</h1>
      <p className="mt-2 text-slate-500 dark:text-slate-400">{t('auth.loginSubtitle')}</p>
      <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
        {error && <Alert>{error}</Alert>}
        <Field label={t('auth.identifier')}>
          <input className="input" value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" autoFocus />
        </Field>
        <Field label={t('auth.password')}>
          <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </Field>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500" />
          {t('auth.remember')}
        </label>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? <Spinner className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}{t('auth.login')}</button>
      </form>
      <div className="mt-8 flex items-center gap-3 text-sm text-slate-500">
        <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />{t('auth.noAccount')}<span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
      </div>
      <Link to="/register" className="btn-ghost mt-4 w-full py-3">{t('auth.signup')}</Link>
    </AuthLayout>
  );
}
