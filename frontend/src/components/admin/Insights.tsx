import React, { useEffect, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, Pie, PieChart, ResponsiveContainer, Sector, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '@/lib/api';
import SwapGrid, { SwapItem } from '@/components/kit/SwapGrid';
import { axis, ChartCard, ChartTip } from '@/components/kit/charts';
import { roleName } from '@/lib/permissions';
import './Insights.css';

interface Slice {
  name: string;
  value: number;
}
interface Analytics {
  revenue: { month: string; amount: number }[];
  policiesByType: Slice[];
  claimsByStatus: Slice[];
}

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
      aside={<p className="insights-p">{money(total)}</p>}
    >
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={revenue} margin={{ top: 8, right: 8 }}>
          <defs>
            <linearGradient id="premiumFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" className="insights-fade-from" />
              <stop offset="100%" className="insights-fade-to" />
            </linearGradient>
            <linearGradient id="premiumLine" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" className="insights-from" />
              <stop offset="100%" className="insights-to" />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" tickFormatter={month} {...axis} />
          <YAxis tickFormatter={shortMoney} width={48} {...axis} />
          <Tooltip content={<ChartTip title={monthYear} value={money} />} />
          <Area type="monotone" dataKey="amount" stroke="url(#premiumLine)" fill="url(#premiumFill)"
            activeDot={{ r: 6 }} />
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
  // Color belongs to the policy type, not to its position (see Insights.css)
  const color = (name: string) => `insights-type insights-type-${name}`;

  return (
    <ChartCard title="Policy mix">
      <div className="insights-div">
        <ResponsiveContainer width="100%" height={170}>
          <PieChart>
            <Pie data={slices} dataKey="value" nameKey="name" innerRadius={58} outerRadius={80} paddingAngle={2} cornerRadius={6}
              activeIndex={hover} activeShape={(props: any) => <Sector {...props} outerRadius={props.outerRadius + 6} />}
              onMouseEnter={(_: unknown, index: number) => setHover(index)} onMouseLeave={() => setHover(undefined)}>
              {slices.map((s) => (
                <Cell key={s.name} className={color(s.name)} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        {/* The hole shows the total, or the slice being pointed at */}
        <div className="insights-div-2">
          <span className="insights-span">{focus ? focus.value : total}</span>
          <span className="insights-span-2">{focus ? `${roleName(focus.name)} · ${share(focus.value)}%` : 'policies'}</span>
        </div>
      </div>
      <ul className="insights-ul">
        {slices.map((s, i) => (
          <li key={s.name} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(undefined)} className="insights-li">
            <svg className="insights-svg" aria-hidden="true">
              <rect width="100%" height="100%" className={color(s.name)} />
            </svg>
            <span className="insights-span-3">{roleName(s.name)}</span>
            <span className="insights-span-4">{share(s.value)}%</span>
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
            <stop offset="0%" className="insights-from" />
            <stop offset="100%" className="insights-to" />
          </linearGradient>
        </defs>
        <XAxis type="number" hide allowDecimals={false} />
        <YAxis type="category" dataKey="name" tickFormatter={roleName} width={124} {...axis} />
        <Tooltip content={<ChartTip title={roleName} value={(v) => `${v} ${v === 1 ? 'claim' : 'claims'}`} />} />
        <Bar dataKey="value" barSize={16} radius={[0, 8, 8, 0]} fill="url(#stageFill)" background={{ radius: 8 }}>
          <LabelList dataKey="value" position="right" />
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
        { id: 'revenue', size: 'insights-charts', content: <Premiums revenue={data.revenue} /> },
        { id: 'policy-mix', size: 'insights-charts-2', content: <PolicyMix slices={data.policiesByType} /> },
        { id: 'claim-stages', size: 'insights-charts-3', content: <ClaimStages stages={data.claimsByStatus} /> },
      ]
    : [];

  return (
    <SwapGrid
      storageKey="assureme-dashboard-cards"
      className="insights-swap-grid"
      items={[...cards, ...charts]}
    />
  );
};

export default Insights;
