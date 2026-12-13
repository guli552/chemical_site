import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { Theme } from '../types';

interface Ctx { theme: Theme; setTheme: (t: Theme) => void }
const ThemeCtx = createContext<Ctx>({ theme: 'light', setTheme: () => {} });

function initial(): Theme {
  const s = localStorage.getItem('theme');
  if (s === 'dark' || s === 'light') return s;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(initial);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('theme', theme);
  }, [theme]);
  const setTheme = useCallback((t: Theme) => setThemeState(t), []);
  return <ThemeCtx.Provider value={{ theme, setTheme }}>{children}</ThemeCtx.Provider>;
}
export const useTheme = () => useContext(ThemeCtx);
