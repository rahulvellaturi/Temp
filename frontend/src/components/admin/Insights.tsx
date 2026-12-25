import React, { useEffect, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '@/lib/api';
import Card from '@/components/common/Card';
import SwapGrid, { SwapItem } from '@/components/kit/SwapGrid';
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

const COLORS = ['#4f46e5', '#0891b2', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#64748b'];
const money = (v: number) => `$${Math.round(v).toLocaleString()}`;
const month = (value: string) => new Date(`${value}-15`).toLocaleString('en-US', { month: 'short' });

const Insights: React.FC<{ cards: SwapItem[] }> = ({ cards }) => {
  const [data, setData] = useState<Analytics>();

  useEffect(() => {
    api.get('/admin/analytics').then((r) => setData(r.data)).catch(() => setData(undefined));
  }, []);


  const charts: SwapItem[] = data
    ? [
        { id: 'revenue', size: 'h-80 lg:col-span-3', content: (
      <Card className="p-5">
        <h3 className="mb-4 font-semibold text-neutral-800">Premiums collected, last 12 months</h3>
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={data.revenue}>
            <defs>
              <linearGradient id="premium" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4f46e5" stopOpacity={0.45} />
                <stop offset="100%" stopColor="#4f46e5" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="month" tickFormatter={month} fontSize={12} />
            <YAxis tickFormatter={money} fontSize={12} width={60} />
            <Tooltip formatter={(v: number) => money(v)} labelFormatter={month} />
            <Area type="monotone" dataKey="amount" name="Premiums" stroke="#4f46e5" strokeWidth={3} fill="url(#premium)" />
          </AreaChart>
        </ResponsiveContainer>
      </Card>
        ) },
        { id: 'policy-mix', size: 'h-80', content: (
      <Card className="p-5">
        <h3 className="mb-2 font-semibold text-neutral-800">Policy mix</h3>
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie data={data.policiesByType} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
              {data.policiesByType.map((s, i) => (
                <Cell key={s.name} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
        <div className="flex flex-wrap justify-center gap-3 text-xs">
          {data.policiesByType.map((s, i) => (
            <span key={s.name} className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
              {roleName(s.name)} {s.value}
            </span>
          ))}
        </div>
      </Card>
        ) },
        { id: 'claim-stages', size: 'h-80 lg:col-span-2', content: (
      <Card className="p-5">
        <h3 className="mb-2 font-semibold text-neutral-800">Claims by stage</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data.claimsByStatus} layout="vertical">
            <XAxis type="number" allowDecimals={false} fontSize={12} />
            <YAxis type="category" dataKey="name" tickFormatter={roleName} width={120} fontSize={11} />
            <Tooltip labelFormatter={roleName} />
            <Bar dataKey="value" name="Claims" radius={[0, 8, 8, 0]} fill="#0891b2" />
          </BarChart>
        </ResponsiveContainer>
      </Card>
        ) },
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
