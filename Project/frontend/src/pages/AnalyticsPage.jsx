import { useState } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { api } from '../services/api.js';
import { useFetch } from '../hooks/useFetch.js';
import Card from '../components/ui/Card.jsx';
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx';
import CategoryDoughnutChart from '../components/charts/CategoryDoughnutChart.jsx';
import MonthlyBarChart from '../components/charts/MonthlyBarChart.jsx';
import WeeklyLineChart from '../components/charts/WeeklyLineChart.jsx';
import MonthlyComparisonChart from '../components/charts/MonthlyComparisonChart.jsx';
import SavingsProgressChart from '../components/charts/SavingsProgressChart.jsx';
import BudgetUsageChart from '../components/charts/BudgetUsageChart.jsx';
import { MONTH_NAMES } from '../utils/constants.js';
import { formatINR } from '../utils/formatters.js';

export default function AnalyticsPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const yearOptions = [now.getFullYear(), now.getFullYear() - 1, now.getFullYear() - 2];

  const { data, loading, error } = useFetch(
    () => api.getDashboardSummary({ month, year }),
    [month, year]
  );

  const summary = data?.summary || {};
  const delta = summary.month_change_percentage;

  return (
    <div className="space-y-6">
      {/* Header with month/year filter */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Analytics</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Interactive visualizations powered by your real Supabase database records.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            className="kp-input py-2 w-36"
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            aria-label="Select month"
          >
            {MONTH_NAMES.map((name, idx) => (
              <option key={name} value={idx + 1}>
                {name}
              </option>
            ))}
          </select>
          <select
            className="kp-input py-2 w-24"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            aria-label="Select year"
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Crunching your spending analytics..." />
      ) : error ? (
        <Card className="p-6 text-center text-sm font-semibold text-rose-600">{error}</Card>
      ) : (
        <>
          {/* Summary strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {data?.period?.label} Total
              </p>
              <p className="mt-1.5 text-2xl font-extrabold text-slate-900 tabular-nums">
                {formatINR(summary.total_this_month)}
              </p>
              {delta !== null && delta !== undefined ? (
                <p
                  className={`mt-1 text-xs font-semibold inline-flex items-center gap-1 ${
                    delta > 0 ? 'text-rose-600' : 'text-emerald-600'
                  }`}
                >
                  {delta > 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                  {Math.abs(delta)}% {delta > 0 ? 'higher' : 'lower'} than {data?.period?.previous_label}
                </p>
              ) : (
                <p className="mt-1 text-xs text-slate-400">
                  vs {formatINR(summary.total_prev_month)} last month
                </p>
              )}
            </Card>

            <Card className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Daily Average
              </p>
              <p className="mt-1.5 text-2xl font-extrabold text-slate-900 tabular-nums">
                {formatINR(summary.average_daily_spending)}
              </p>
              <p className="mt-1 text-xs text-slate-400">Per day in {data?.period?.label}</p>
            </Card>

            <Card className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Total Savings Progress
              </p>
              <p className="mt-1.5 text-2xl font-extrabold text-emerald-700 tabular-nums">
                {formatINR(summary.total_savings)}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Target pool: {formatINR(summary.total_savings_target)}
              </p>
            </Card>
          </div>

          {/* Row 1: Category Doughnut + Budget Usage */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Card className="p-6 lg:col-span-7">
              <h2 className="text-base font-bold text-slate-900">Category-wise Spending</h2>
              <p className="text-xs text-slate-500 mb-3">
                Doughnut breakdown for {data?.period?.label}
              </p>
              <CategoryDoughnutChart data={data?.category_breakdown || []} height={300} />
            </Card>

            <Card className="p-6 lg:col-span-5">
              <h2 className="text-base font-bold text-slate-900">Budget Usage</h2>
              <p className="text-xs text-slate-500 mb-3">
                Real-time spending vs monthly limit
              </p>
              <BudgetUsageChart budget={data?.budget} height={300} />
            </Card>
          </div>

          {/* Row 2: Monthly Bar + Weekly Line */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="p-6">
              <h2 className="text-base font-bold text-slate-900">Monthly Expense Trend</h2>
              <p className="text-xs text-slate-500 mb-3">Last 6 months spending comparison</p>
              <MonthlyBarChart data={data?.monthly_trend || []} height={290} />
            </Card>

            <Card className="p-6">
              <h2 className="text-base font-bold text-slate-900">Weekly Spending Pattern</h2>
              <p className="text-xs text-slate-500 mb-3">Current week (Mon – Sun)</p>
              <WeeklyLineChart data={data?.weekly_trend || []} height={290} />
            </Card>
          </div>

          {/* Row 3: Monthly Comparison + Savings Progress */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="p-6">
              <h2 className="text-base font-bold text-slate-900">Month-over-Month Comparison</h2>
              <p className="text-xs text-slate-500 mb-3">
                {data?.period?.previous_label} vs {data?.period?.label} by category
              </p>
              <MonthlyComparisonChart
                data={data?.monthly_comparison?.by_category || []}
                currentLabel={data?.period?.label}
                previousLabel={data?.period?.previous_label}
                height={290}
              />
            </Card>

            <Card className="p-6">
              <h2 className="text-base font-bold text-slate-900">Savings Goals Progress</h2>
              <p className="text-xs text-slate-500 mb-3">Saved amount vs target across goals</p>
              <SavingsProgressChart goals={data?.savings_goals || []} height={290} />
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
