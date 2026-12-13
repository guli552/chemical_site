import { UserPlus } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Field, PasswordInput, Spinner } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useErrorText } from '../hooks/useErrorText';
import AuthLayout from '../layouts/AuthLayout';

export default function Register() {
  const { t } = useTranslation();
  const { register } = useAuth();
  const nav = useNavigate();
  const err = useErrorText();
  const [f, setF] = useState({ fullName: '', username: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  // Same rules as the backend (the backend always validates again).
  const validate = () => {
    const x: Record<string, string> = {};
    if (f.fullName.trim().length < 2) x.fullName = err.field('fullname_required');
    if (!/^[A-Za-z0-9_.]{3,30}$/.test(f.username.trim())) x.username = err.field('username_invalid');
    if (f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email.trim())) x.email = err.field('email_invalid');
    if (f.password.length < 8) x.password = err.field('password_short');
    if (f.confirmPassword !== f.password) x.confirmPassword = err.field('password_mismatch');
    return x;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const x = validate(); setErrors(x); setError('');
    if (Object.keys(x).length) return;
    setBusy(true);
    try {
      await register({ ...f, fullName: f.fullName.trim(), username: f.username.trim(), email: f.email.trim() });
      nav('/dashboard', { replace: true });
    } catch (ex) {
      const fe = err.fieldErrors(ex);
      if (Object.keys(fe).length) setErrors(fe); else setError(err.text(ex));
    } finally { setBusy(false); }
  };

  return (
    <AuthLayout>
      <h1 className="text-3xl font-extrabold">{t('auth.registerTitle')}</h1>
      <p className="mt-2 text-slate-500 dark:text-slate-400">{t('auth.registerSubtitle')}</p>
      <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
        {error && <Alert>{error}</Alert>}
        <Field label={t('auth.fullName')} error={errors.fullName}><input className="input" value={f.fullName} onChange={set('fullName')} autoComplete="name" autoFocus /></Field>
        <Field label={t('auth.username')} error={errors.username} hint={t('auth.usernameHint')}><input className="input" value={f.username} onChange={set('username')} autoComplete="username" /></Field>
        <Field label={`${t('auth.email')} (${t('common.optional')})`} error={errors.email}><input className="input" type="email" value={f.email} onChange={set('email')} autoComplete="email" /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('auth.password')} error={errors.password}><PasswordInput value={f.password} onChange={set('password')} autoComplete="new-password" /></Field>
          <Field label={t('auth.confirmPassword')} error={errors.confirmPassword}><PasswordInput value={f.confirmPassword} onChange={set('confirmPassword')} autoComplete="new-password" /></Field>
        </div>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? <Spinner className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}{t('auth.createAccount')}</button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">{t('auth.haveAccount')}{' '}
        <Link to="/login" className="font-semibold text-violet-600 hover:underline dark:text-cyan-300">{t('auth.backToLogin')}</Link></p>
    </AuthLayout>
  );
}
