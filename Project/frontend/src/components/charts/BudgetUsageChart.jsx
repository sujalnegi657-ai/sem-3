import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Gauge } from 'lucide-react';
import EmptyState from '../ui/EmptyState.jsx';
import { formatINR } from '../../utils/formatters.js';

export default function BudgetUsageChart({ budget, height = 240 }) {
  if (!budget) {
    return (
      <EmptyState
        icon={Gauge}
        title="No monthly budget set"
        description="Set a monthly spending limit to monitor budget usage in real time."
        compact
      />
    );
  }

  const spent = Number(budget.spent_amount) || 0;
  const total = Number(budget.amount) || 1;
  const remaining = Math.max(0, total - spent);
  const pct = Number(budget.usage_percentage) || 0;

  const activeColor =
    pct >= 100 ? '#DC2626' : pct >= 90 ? '#EA580C' : pct >= 75 ? '#D97706' : '#6D28D9';

  const data = [
    { name: 'Spent', value: Math.min(spent, total) },
    { name: 'Remaining', value: remaining },
  ];

  return (
    <div className="relative" style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="52%"
            startAngle={210}
            endAngle={-30}
            innerRadius="68%"
            outerRadius="88%"
            stroke="none"
            cornerRadius={8}
          >
            <Cell fill={activeColor} />
            <Cell fill="#EDE9FE" />
          </Pie>
          <Tooltip formatter={(val) => formatINR(val)} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-3">
        <span className="text-3xl font-extrabold text-slate-900 tabular-nums">
          {Math.round(pct)}%
        </span>
        <span className="text-xs font-medium text-slate-500 mt-0.5">
          {pct >= 100 ? 'Over budget' : 'of budget used'}
        </span>
        <span className="text-[11px] font-semibold text-slate-400 mt-1 tabular-nums">
          {formatINR(spent, { whole: true })} / {formatINR(total, { whole: true })}
        </span>
      </div>
    </div>
  );
}
