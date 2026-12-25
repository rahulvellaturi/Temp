import React, { useEffect, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, Pie, PieChart, ResponsiveContainer, Sector, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '@/lib/api';
import SwapGrid, { SwapItem } from '@/components/kit/SwapGrid';
import { axis, ChartCard, ChartTip } from '@/components/kit/charts';
import { roleName } from '@/lib/permissions';

interface Slice {
  name: string;
  value: number;
}
interface Analytics {
  revenue: { month: string; amount: number }[];
  policiesByType: Slice[];
  claimsByStatus: Slice[];
}

// Color belongs to the policy type, not to its position. Checked for color-blind separation.
const TYPE_COLORS: Record<string, string> = { AUTO: '#4f46e5', HOME: '#0d9488', LIFE: '#d97706', HEALTH: '#0284c7', OTHER: '#db2777' };
const STAGES = ['SUBMITTED', 'UNDER_REVIEW', 'ADJUSTER_ASSIGNED', 'APPROVED', 'PAID', 'REJECTED', 'CLOSED'];
const money = (v: number) => `$${Math.round(v).toLocaleString()}`;
const shortMoney = (v: number) => (v >= 1000 ? `$${+(v / 1000).toFixed(1)}k` : `$${v}`);
const month = (value: string) => new Date(`${value}-15`).toLocaleString('en-US', { month: 'short' });
const monthYear = (value: string) => new Date(`${value}-15`).toLocaleString('en-US', { month: 'long', year: 'numeric' });

const Premiums: React.FC<{ revenue: Analytics['revenue'] }> = ({ revenue }) => {
  const total = revenue.reduce((sum, r) => sum + r.amount, 0);
  return (
    <ChartCard
      title="Premiums collected, last 12 months"
      aside={<p className="text-right text-xl font-bold text-neutral-900">{money(total)}</p>}
    >
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={revenue} margin={{ top: 8, right: 8 }}>
          <defs>
            <linearGradient id="premiumFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4f46e5" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#0d9488" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="premiumLine" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#4f46e5" />
              <stop offset="100%" stopColor="#0d9488" />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="#eef2f7" />
          <XAxis dataKey="month" tickFormatter={month} {...axis} />
          <YAxis tickFormatter={shortMoney} width={48} {...axis} />
          <Tooltip content={<ChartTip title={monthYear} value={money} />} cursor={{ stroke: '#4f46e5', strokeDasharray: '4 4' }} />
          <Area type="monotone" dataKey="amount" stroke="url(#premiumLine)" strokeWidth={3} fill="url(#premiumFill)"
            activeDot={{ r: 6, fill: '#4f46e5', stroke: '#fff', strokeWidth: 3 }} />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  );
};

const PolicyMix: React.FC<{ slices: Slice[] }> = ({ slices }) => {
  const [hover, setHover] = useState<number>();
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const share = (value: number) => Math.round((value / (total || 1)) * 100);
  const focus = hover === undefined ? undefined : slices[hover];
  const color = (name: string) => TYPE_COLORS[name] ?? '#64748b';

  return (
    <ChartCard title="Policy mix">
      <div className="relative">
        <ResponsiveContainer width="100%" height={170}>
          <PieChart>
            <Pie data={slices} dataKey="value" nameKey="name" innerRadius={58} outerRadius={80} paddingAngle={2} cornerRadius={6}
              stroke="none" activeIndex={hover} activeShape={(props: any) => <Sector {...props} outerRadius={props.outerRadius + 6} />}
              onMouseEnter={(_: unknown, index: number) => setHover(index)} onMouseLeave={() => setHover(undefined)}>
              {slices.map((s) => (
                <Cell key={s.name} fill={color(s.name)} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        {/* The hole shows the total, or the slice being pointed at */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-neutral-900">{focus ? focus.value : total}</span>
          <span className="text-xs text-neutral-500">{focus ? `${roleName(focus.name)} · ${share(focus.value)}%` : 'policies'}</span>
        </div>
      </div>
      <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
        {slices.map((s, i) => (
          <li key={s.name} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(undefined)} className="flex items-center gap-2">
            <svg className="h-2.5 w-2.5 shrink-0 rounded-sm" aria-hidden="true">
              <rect width="100%" height="100%" fill={color(s.name)} />
            </svg>
            <span className="text-neutral-600">{roleName(s.name)}</span>
            <span className="ml-auto font-semibold text-neutral-900">{share(s.value)}%</span>
          </li>
        ))}
      </ul>
    </ChartCard>
  );
};

const ClaimStages: React.FC<{ stages: Slice[] }> = ({ stages }) => (
  <ChartCard title="Claims by stage">
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={[...stages].sort((a, b) => STAGES.indexOf(a.name) - STAGES.indexOf(b.name))} layout="vertical" margin={{ right: 28 }}>
        <defs>
          <linearGradient id="stageFill" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#4f46e5" />
            <stop offset="100%" stopColor="#0d9488" />
          </linearGradient>
        </defs>
        <XAxis type="number" hide allowDecimals={false} />
        <YAxis type="category" dataKey="name" tickFormatter={roleName} width={124} {...axis} />
        <Tooltip content={<ChartTip title={roleName} value={(v) => `${v} ${v === 1 ? 'claim' : 'claims'}`} />} cursor={{ fill: '#f1f5f9' }} />
        <Bar dataKey="value" barSize={16} radius={[0, 8, 8, 0]} fill="url(#stageFill)" background={{ fill: '#f8fafc', radius: 8 }}>
          <LabelList dataKey="value" position="right" fill="#334155" fontSize={12} fontWeight={600} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  </ChartCard>
);

const Insights: React.FC<{ cards: SwapItem[] }> = ({ cards }) => {
  const [data, setData] = useState<Analytics>();

  useEffect(() => {
    api.get('/admin/analytics').then((r) => setData(r.data)).catch(() => setData(undefined));
  }, []);

  const charts: SwapItem[] = data
    ? [
        { id: 'revenue', size: 'h-80 lg:col-span-3', content: <Premiums revenue={data.revenue} /> },
        { id: 'policy-mix', size: 'h-80', content: <PolicyMix slices={data.policiesByType} /> },
        { id: 'claim-stages', size: 'h-80 lg:col-span-2', content: <ClaimStages stages={data.claimsByStatus} /> },
      ]
    : [];

  return (
    <SwapGrid
      storageKey="assureme-dashboard-cards"
      className="grid-cols-1 gap-6 lg:grid-cols-3"
      items={[...cards, ...charts]}
    />
  );
};

export default Insights;
