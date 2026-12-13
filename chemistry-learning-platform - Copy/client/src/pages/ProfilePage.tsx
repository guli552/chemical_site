import { KeyRound, Save, ShieldCheck } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Field, PageHeader, PasswordInput, Spinner } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useErrorText } from '../hooks/useErrorText';
import { api } from '../services/api';
import { User } from '../types';
import { fmtDate, fmtDateTime } from '../utils/helpers';

// Shared by students and the administrator.
export default function ProfilePage() {
  const { t, i18n } = useTranslation();
  const { user, setUser } = useAuth();
  const toast = useToast();
  const err = useErrorText();
  const [p, setP] = useState({ fullName: user!.fullName, username: user!.username, email: user!.email ?? '' });
  const [pErr, setPErr] = useState<Record<string, string>>({});
  const [pBusy, setPBusy] = useState(false);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwErr, setPwErr] = useState<Record<string, string>>({});
  const [pwBusy, setPwBusy] = useState(false);
  const [general, setGeneral] = useState('');

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault(); setPErr({}); setGeneral('');
    const x: Record<string, string> = {};
    if (p.fullName.trim().length < 2) x.fullName = err.field('fullname_required');
    if (!/^[A-Za-z0-9_.]{3,30}$/.test(p.username.trim())) x.username = err.field('username_invalid');
    if (p.email.trim() && !/^\S+@\S+\.\S+$/.test(p.email.trim())) x.email = err.field('email_invalid');
    if (Object.keys(x).length) return setPErr(x);
    setPBusy(true);
    try {
      const r = await api.patch<{ user: User }>('/me', { fullName: p.fullName.trim(), username: p.username.trim(), email: p.email.trim() });
      setUser(r.user); toast(t('common.saved'));
    } catch (ex) { const fe = err.fieldErrors(ex); Object.keys(fe).length ? setPErr(fe) : setGeneral(err.text(ex)); } finally { setPBusy(false); }
  };

  const savePassword = async (e: FormEvent) => {
    e.preventDefault(); setPwErr({});
    const x: Record<string, string> = {};
    if (!pw.currentPassword) x.currentPassword = err.field('required');
    if (pw.newPassword.length < 8) x.newPassword = err.field('password_short');
    if (pw.newPassword !== pw.confirmPassword) x.confirmPassword = err.field('password_mismatch');
    if (Object.keys(x).length) return setPwErr(x);
    setPwBusy(true);
    try {
      await api.put('/me/password', pw);
      setPw({ currentPassword: '', newPassword: '', confirmPassword: '' }); toast(t('profile.passwordChanged'));
    } catch (ex) { const fe = err.fieldErrors(ex); setPwErr(Object.keys(fe).length ? fe : { currentPassword: err.text(ex) }); } finally { setPwBusy(false); }
  };

  return (
    <>
      <PageHeader title={t('profile.title')} subtitle={t('profile.subtitle')} />
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="card h-fit p-6 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-violet-500 to-cyan-400 text-3xl font-bold text-white">{user!.fullName.charAt(0).toUpperCase()}</div>
          <div className="mt-4 text-lg font-semibold">{user!.fullName}</div>
          <div className="text-sm text-slate-500">@{user!.username}</div>
          <span className="badge mt-3 bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300"><ShieldCheck className="h-3.5 w-3.5" />{t(`roles.${user!.role}`)}</span>
          <dl className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-left text-sm dark:border-white/10">
            <div className="flex justify-between"><dt className="text-slate-500">{t('profile.memberSince')}</dt><dd>{fmtDate(user!.createdAt, i18n.language)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">{t('profile.lastLogin')}</dt><dd>{fmtDateTime(user!.lastLoginAt, i18n.language)}</dd></div>
          </dl>
          {user!.role === 'ADMIN' && <p className="mt-4 rounded-xl bg-violet-50 p-3 text-left text-xs text-violet-700 dark:bg-violet-500/10 dark:text-violet-300">{t('profile.adminNote')}</p>}
        </div>

        <div className="space-y-6">
          <form onSubmit={saveProfile} className="card space-y-4 p-6" noValidate>
            <h2 className="text-lg font-semibold">{t('profile.personal')}</h2>
            {general && <Alert>{general}</Alert>}
            <Field label={t('auth.fullName')} error={pErr.fullName}><input className="input" value={p.fullName} onChange={(e) => setP({ ...p, fullName: e.target.value })} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('auth.username')} error={pErr.username}><input className="input" value={p.username} onChange={(e) => setP({ ...p, username: e.target.value })} /></Field>
              <Field label={`${t('auth.email')} (${t('common.optional')})`} error={pErr.email}><input className="input" value={p.email} onChange={(e) => setP({ ...p, email: e.target.value })} /></Field>
            </div>
            <button className="btn-primary" disabled={pBusy}>{pBusy ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />}{t('common.save')}</button>
          </form>

          <form onSubmit={savePassword} className="card space-y-4 p-6" noValidate>
            <h2 className="text-lg font-semibold">{t('profile.security')}</h2>
            <Field label={t('profile.currentPassword')} error={pwErr.currentPassword}><PasswordInput value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} autoComplete="current-password" /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('profile.newPassword')} error={pwErr.newPassword}><PasswordInput value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} autoComplete="new-password" /></Field>
              <Field label={t('profile.confirmNewPassword')} error={pwErr.confirmPassword}><PasswordInput value={pw.confirmPassword} onChange={(e) => setPw({ ...pw, confirmPassword: e.target.value })} autoComplete="new-password" /></Field>
            </div>
            <button className="btn-primary" disabled={pwBusy}>{pwBusy ? <Spinner className="h-4 w-4" /> : <KeyRound className="h-4 w-4" />}{t('profile.changePassword')}</button>
          </form>
        </div>
      </div>
    </>
  );
}
