import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import EmptyState from '../ui/EmptyState.jsx';
import { formatINR, formatINRCompact } from '../../utils/formatters.js';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-lg text-xs">
      <p className="font-bold text-slate-800">{label}</p>
      <p className="mt-1 font-semibold text-brand-700 tabular-nums">
        {formatINR(payload[0].value)}
      </p>
    </div>
  );
}

export default function MonthlyBarChart({ data = [], height = 280 }) {
  const hasAnyValue = data.some((d) => d.total > 0);
  if (!data || data.length === 0 || !hasAnyValue) {
    return (
      <EmptyState
        icon={BarChart3}
        title="No monthly history yet"
        description="Your 6-month expense trend will appear here as you log expenses."
        compact
      />
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 10, right: 12, left: -6, bottom: 0 }}>
          <defs>
            <linearGradient id="monthlyPurpleBar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6D28D9" />
              <stop offset="100%" stopColor="#A78BFA" />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={formatINRCompact} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: '#F5F3FF' }} />
          <Bar dataKey="total" name="Expenses" fill="url(#monthlyPurpleBar)" radius={[8, 8, 0, 0]} maxBarSize={44} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
