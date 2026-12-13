import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../services/api';
import { User } from '../types';
import { useTheme } from './ThemeContext';

interface RegisterData { fullName: string; username: string; email: string; password: string; confirmPassword: string }
interface Ctx {
  user: User | null; loading: boolean;
  login: (identifier: string, password: string, remember: boolean) => Promise<User>;
  register: (d: RegisterData) => Promise<User>;
  logout: () => Promise<void>;
  setUser: (u: User) => void;
}
const AuthCtx = createContext<Ctx>(null as unknown as Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const { i18n } = useTranslation();
  const { theme, setTheme } = useTheme();

  // After sign-in, the saved preferences of the account are applied.
  const applyPrefs = useCallback((u: User) => {
    if (u.language && u.language !== i18n.language) i18n.changeLanguage(u.language);
    if (u.theme) setTheme(u.theme);
  }, [i18n, setTheme]);

  const setUser = useCallback((u: User) => setUserState(u), []);

  useEffect(() => {
    api.get<{ user: User }>('/auth/me')
      .then((r) => { setUserState(r.user); applyPrefs(r.user); })
      .catch(() => setUserState(null))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login: Ctx['login'] = async (identifier, password, remember) => {
    const r = await api.post<{ user: User }>('/auth/login', { identifier, password, remember });
    setUserState(r.user); applyPrefs(r.user);
    return r.user;
  };
  const register: Ctx['register'] = async (d) => {
    const r = await api.post<{ user: User }>('/auth/register', { ...d, language: i18n.language, theme });
    setUserState(r.user);
    return r.user;
  };
  const logout = async () => { try { await api.post('/auth/logout'); } finally { setUserState(null); } };

  return <AuthCtx.Provider value={{ user, loading, login, register, logout, setUser }}>{children}</AuthCtx.Provider>;
}
export const useAuth = () => useContext(AuthCtx);
