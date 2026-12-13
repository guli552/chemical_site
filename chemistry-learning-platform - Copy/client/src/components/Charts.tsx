import { BarChart3 } from 'lucide-react';
import { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DayPoint } from '../types';
import { shortDay } from '../utils/helpers';
import { EmptyState } from './ui';

const tip = { background: 'var(--tip-bg)', color: 'var(--tip-fg)', border: 'none', borderRadius: 12, boxShadow: '0 8px 24px rgba(0,0,0,.18)', fontSize: 12 };
const tick = { fill: '#94a3b8', fontSize: 11 };
const grid = 'rgba(148,163,184,.25)';

export function ChartCard({ title, hint, empty, children }: { title: string; hint?: string; empty: boolean; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <section className="card p-5">
      <div className="mb-4"><h3 className="font-semibold">{title}</h3>{hint && <p className="text-xs text-slate-500">{hint}</p>}</div>
      {empty ? <EmptyState icon={BarChart3} title={t('analytics.chartEmpty')} /> : <div className="h-64">{children}</div>}
    </section>
  );
}

export function DayAreaChart({ data, color = '#8b5cf6' }: { data: DayPoint[]; color?: string }) {
  const id = `g${color.slice(1)}`;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 5, right: 8, left: -22, bottom: 0 }}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={0.5} /><stop offset="100%" stopColor={color} stopOpacity={0} /></linearGradient></defs>
        <CartesianGrid stroke={grid} vertical={false} />
        <XAxis dataKey="date" tickFormatter={shortDay} tick={tick} axisLine={false} tickLine={false} minTickGap={24} />
        <YAxis allowDecimals={false} tick={tick} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={tip} labelFormatter={shortDay} />
        <Area type="monotone" dataKey="count" stroke={color} strokeWidth={2.5} fill={`url(#${id})`} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function DayBarChart({ data, color = '#22d3ee' }: { data: DayPoint[]; color?: string }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 5, right: 8, left: -22, bottom: 0 }}>
        <CartesianGrid stroke={grid} vertical={false} />
        <XAxis dataKey="date" tickFormatter={shortDay} tick={tick} axisLine={false} tickLine={false} minTickGap={16} />
        <YAxis allowDecimals={false} tick={tick} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={tip} labelFormatter={shortDay} cursor={{ fill: 'rgba(148,163,184,.12)' }} />
        <Bar dataKey="count" fill={color} radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ProgressBars({ data }: { data: { name: string; value: number; color: string }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 5, right: 16, left: 8, bottom: 0 }}>
        <CartesianGrid stroke={grid} horizontal={false} />
        <XAxis type="number" allowDecimals={false} tick={tick} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="name" tick={tick} axisLine={false} tickLine={false} width={110} />
        <Tooltip contentStyle={tip} cursor={{ fill: 'rgba(148,163,184,.12)' }} />
        <Bar dataKey="value" radius={[0, 8, 8, 0]}>{data.map((d) => <Cell key={d.name} fill={d.color} />)}</Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
