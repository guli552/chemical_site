import { BarChart3, Languages, Rocket } from 'lucide-react';
import { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher, ThemeToggle } from '../components/Controls';
import { Logo } from '../components/ui';

function Molecule() {
  return (
    <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full animate-float opacity-30" fill="none" stroke="white" strokeWidth="2">
      <g strokeOpacity=".6"><path d="M120 140 L200 100 L280 140 L280 230 L200 270 L120 230 Z" /><path d="M280 140 L340 90 M120 230 L60 280 M200 270 L220 340" /></g>
      {[[120,140],[200,100],[280,140],[280,230],[200,270],[120,230],[340,90],[60,280],[220,340]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i < 6 ? 12 : 9} fill="white" fillOpacity={i % 2 ? .35 : .7} stroke="none" />
      ))}
    </svg>
  );
}

export default function AuthLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const features = [[Rocket, t('auth.feature1')], [BarChart3, t('auth.feature2')], [Languages, t('auth.feature3')]] as const;
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-ink-900 via-violet-900 to-cyan-700 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -left-24 top-1/3 h-80 w-80 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-violet-500/30 blur-3xl" />
        <Molecule />
        <div className="relative [&_*]:!text-white"><Logo size="lg" /></div>
        <div className="relative max-w-md">
          <h2 className="text-4xl font-extrabold leading-tight !text-white">{t('auth.heroTitle')}</h2>
          <p className="mt-4 text-lg text-white/80">{t('auth.heroText')}</p>
          <ul className="mt-8 space-y-3">
            {features.map(([Icon, text]) => (
              <li key={text} className="flex items-center gap-3 text-white/90">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur"><Icon className="h-4 w-4" /></span>{text}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative text-sm text-white/50">© ChemLab</div>
      </div>
      <div className="relative flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <div className="lg:invisible"><Logo /></div>
          <div className="flex items-center gap-2"><LanguageSwitcher /><ThemeToggle /></div>
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8 animate-rise">{children}</div>
      </div>
    </div>
  );
}
