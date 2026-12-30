import { AlertTriangle, AlertOctagon, Info } from 'lucide-react';
import { formatINR } from '../utils/formatters.js';

export default function BudgetAlerts({ budget, compact = false }) {
  if (!budget || budget.warning_level === 'safe') return null;

  const pct = Number(budget.usage_percentage || 0).toFixed(1);

  const config = {
    exceeded_100: {
      icon: AlertOctagon,
      title: `Budget exceeded (${pct}% used)`,
      message: `You have spent ${formatINR(budget.spent_amount)} out of your ${formatINR(budget.amount)} monthly budget — over by ${formatINR(Math.abs(budget.remaining_amount))}.`,
      styles: 'bg-rose-50 border-rose-200 text-rose-800',
      iconColor: 'text-rose-600',
    },
    warning_90: {
      icon: AlertTriangle,
      title: `Critical budget alert (${pct}% used)`,
      message: `Only ${formatINR(budget.remaining_amount)} left from your ${formatINR(budget.amount)} monthly budget. Slow down non-essential spending.`,
      styles: 'bg-orange-50 border-orange-200 text-orange-800',
      iconColor: 'text-orange-600',
    },
    warning_75: {
      icon: Info,
      title: `Budget heads-up (${pct}% used)`,
      message: `You've used three-quarters of your monthly budget. ${formatINR(budget.remaining_amount)} remaining.`,
      styles: 'bg-amber-50 border-amber-200 text-amber-800',
      iconColor: 'text-amber-600',
    },
  }[budget.warning_level];

  if (!config) return null;
  const Icon = config.icon;

  return (
    <div className={`flex items-start gap-3 rounded-2xl border px-4 ${compact ? 'py-2.5' : 'py-3.5'} ${config.styles}`}>
      <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${config.iconColor}`} />
      <div className="text-xs sm:text-sm">
        <p className="font-bold">{config.title}</p>
        <p className="opacity-90 mt-0.5">{config.message}</p>
      </div>
    </div>
  );
}
