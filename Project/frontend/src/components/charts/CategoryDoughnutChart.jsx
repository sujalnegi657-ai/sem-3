import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { PieChart as PieIcon } from 'lucide-react';
import EmptyState from '../ui/EmptyState.jsx';
import { formatINR } from '../../utils/formatters.js';

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-lg text-xs">
      <div className="flex items-center gap-2 font-bold text-slate-800">
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
        {item.name}
      </div>
      <p className="mt-1 text-slate-600 tabular-nums">
        {formatINR(item.value)} ({item.percentage}%)
      </p>
      <p className="text-slate-400">{item.count} transaction{item.count === 1 ? '' : 's'}</p>
    </div>
  );
}

export default function CategoryDoughnutChart({ data = [], height = 280 }) {
  if (!data || data.length === 0) {
    return (
      <EmptyState
        icon={PieIcon}
        title="No spending data yet"
        description="Add expenses in this month to see your category-wise breakdown."
        compact
      />
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="48%"
            innerRadius="55%"
            outerRadius="82%"
            paddingAngle={3}
            stroke="none"
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color || '#6D28D9'} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend
            verticalAlign="bottom"
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
