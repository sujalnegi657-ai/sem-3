import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import EmptyState from '../ui/EmptyState.jsx';
import { formatDisplayDate, formatINR, formatINRCompact } from '../../utils/formatters.js';

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-lg text-xs">
      <p className="font-bold text-slate-800">{item.day} • {formatDisplayDate(item.date)}</p>
      <p className="mt-1 font-semibold text-brand-700 tabular-nums">
        {formatINR(item.total)}
      </p>
    </div>
  );
}

export default function WeeklyLineChart({ data = [], height = 280 }) {
  const hasAnyValue = data.some((d) => d.total > 0);
  if (!data || data.length === 0 || !hasAnyValue) {
    return (
      <EmptyState
        icon={TrendingUp}
        title="No spending this week"
        description="Log today's expenses to visualize your daily spending curve."
        compact
      />
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 10, right: 14, left: -6, bottom: 0 }}>
          <defs>
            <linearGradient id="weeklyAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#7C3AED" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
          <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={formatINRCompact} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone"
            dataKey="total"
            name="Daily Spend"
            stroke="#5B21B6"
            strokeWidth={2.5}
            fill="url(#weeklyAreaGrad)"
            dot={{ r: 4, fill: '#5B21B6', strokeWidth: 2, stroke: '#fff' }}
            activeDot={{ r: 6, fill: '#7C3AED' }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
