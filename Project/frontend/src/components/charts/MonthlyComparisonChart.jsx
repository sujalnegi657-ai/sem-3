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
import { GitCompareArrows } from 'lucide-react';
import EmptyState from '../ui/EmptyState.jsx';
import { formatINR, formatINRCompact } from '../../utils/formatters.js';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-lg text-xs">
      <p className="font-bold text-slate-800 mb-1">{label}</p>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4 tabular-nums">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
            {entry.name}
          </span>
          <span className="font-semibold text-slate-900">{formatINR(entry.value)}</span>
        </div>
      ))}
    </div>
  );
}

export default function MonthlyComparisonChart({
  data = [],
  currentLabel = 'This Month',
  previousLabel = 'Last Month',
  height = 280,
}) {
  if (!data || data.length === 0) {
    return (
      <EmptyState
        icon={GitCompareArrows}
        title="Nothing to compare yet"
        description="Track expenses across two months to compare category habits."
        compact
      />
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 10, right: 12, left: -6, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
          <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={formatINRCompact} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: '#F5F3FF' }} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '12px' }} />
          <Bar dataKey="previous" name={previousLabel} fill="#CBD5E1" radius={[6, 6, 0, 0]} maxBarSize={28} />
          <Bar dataKey="current" name={currentLabel} fill="#6D28D9" radius={[6, 6, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
