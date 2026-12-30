import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Target } from 'lucide-react';
import EmptyState from '../ui/EmptyState.jsx';
import { formatINR, formatINRCompact } from '../../utils/formatters.js';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-lg text-xs">
      <p className="font-bold text-slate-800 mb-1">{label}</p>
      <p className="text-emerald-700 font-semibold tabular-nums">Saved: {formatINR(item.saved)}</p>
      <p className="text-slate-500 tabular-nums">Target: {formatINR(item.target)}</p>
      <p className="text-brand-700 font-semibold mt-0.5 tabular-nums">{item.percentage}% complete</p>
    </div>
  );
}

export default function SavingsProgressChart({ goals = [], height = 280 }) {
  if (!goals || goals.length === 0) {
    return (
      <EmptyState
        icon={Target}
        title="No savings goals yet"
        description="Create a savings goal like Laptop or Vacation to track progress here."
        compact
      />
    );
  }

  const chartData = goals.slice(0, 6).map((g) => ({
    name: g.name.length > 14 ? `${g.name.slice(0, 14)}…` : g.name,
    saved: g.saved_amount,
    remaining: g.remaining_amount,
    target: g.target_amount,
    percentage: g.completion_percentage,
  }));

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <BarChart data={chartData} layout="vertical" margin={{ top: 8, right: 18, left: 10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
          <XAxis type="number" tickFormatter={formatINRCompact} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="name" width={95} tick={{ fontSize: 12, fill: '#334155' }} axisLine={false} tickLine={false} />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: '#F8FAFC' }} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '12px' }} />
          <Bar dataKey="saved" name="Saved" stackId="a" fill="#10B981" radius={[6, 0, 0, 6]} maxBarSize={26} />
          <Bar dataKey="remaining" name="Remaining" stackId="a" fill="#EDE9FE" radius={[0, 6, 6, 0]} maxBarSize={26} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
