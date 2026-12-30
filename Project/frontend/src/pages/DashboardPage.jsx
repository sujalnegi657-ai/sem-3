import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Wallet,
  CalendarDays,
  CalendarRange,
  TrendingUp,
  Target,
  PiggyBank,
  ArrowRight,
  ReceiptText,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { api } from '../services/api.js';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Badge from '../components/ui/Badge.jsx';
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import CategoryIcon from '../components/CategoryIcon.jsx';
import BudgetAlerts from '../components/BudgetAlerts.jsx';
import ExpenseModal from '../components/ExpenseModal.jsx';
import CategoryDoughnutChart from '../components/charts/CategoryDoughnutChart.jsx';
import MonthlyBarChart from '../components/charts/MonthlyBarChart.jsx';
import { formatDisplayDate, formatINR, getGreeting } from '../utils/formatters.js';

export default function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  const {
    data: dashboard,
    loading,
    error,
    refetch,
  } = useFetch(() => api.getDashboardSummary({ month, year }), [month, year]);

  const { data: categories } = useFetch(() => api.getCategories(), []);

  const handleAddExpense = async (payload) => {
    setSaving(true);
    try {
      await api.createExpense(payload);
      toast.success('Expense added successfully!');
      refetch();
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading your financial dashboard..." />;
  }

  if (error) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm font-semibold text-rose-600">{error}</p>
        <Button className="mt-4" variant="secondary" onClick={refetch}>
          Try Again
        </Button>
      </Card>
    );
  }

  const summary = dashboard?.summary || {};
  const budget = dashboard?.budget || null;
  const recent = dashboard?.recent_transactions || [];
  const categoryBreakdown = dashboard?.category_breakdown || [];
  const monthlyTrend = dashboard?.monthly_trend || [];
  const goals = dashboard?.savings_goals || [];

  const kpis = [
    {
      label: 'This Month',
      value: formatINR(summary.total_this_month),
      hint: dashboard?.period?.label,
      icon: CalendarDays,
      accent: 'text-brand-700 bg-brand-50',
    },
    {
      label: 'This Week',
      value: formatINR(summary.total_this_week),
      hint: 'Mon – Sun spend',
      icon: CalendarRange,
      accent: 'text-indigo-700 bg-indigo-50',
    },
    {
      label: "Today's Spend",
      value: formatINR(summary.total_today),
      hint: 'Logged today',
      icon: Wallet,
      accent: 'text-sky-700 bg-sky-50',
    },
    {
      label: 'Avg Daily Spend',
      value: formatINR(summary.average_daily_spending),
      hint: 'Current month avg',
      icon: TrendingUp,
      accent: 'text-amber-700 bg-amber-50',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero greeting banner */}
      <section className="kp-gradient-hero rounded-3xl p-6 sm:p-8 text-white shadow-glow relative overflow-hidden">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-purple-200">
              {dashboard?.period?.label} Overview
            </p>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight">
              {getGreeting(user?.full_name)}
            </h1>
            <p className="mt-1 text-sm text-purple-100/90">
              Track Kharch, Plan Behtar — here is where your money stands right now.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button
              onClick={() => setExpenseModalOpen(true)}
              className="!bg-white !text-brand-800 hover:!bg-purple-50 !bg-none shadow-lg"
            >
              <Plus className="h-4 w-4" />
              Add Expense
            </Button>
            <Link to="/savings">
              <Button className="!bg-white/15 !text-white hover:!bg-white/25 border border-white/20 !bg-none shadow-none">
                <Target className="h-4 w-4" />
                Savings Goals
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Budget alerts when >= 75% */}
      <BudgetAlerts budget={budget} />

      {/* Top 4 KPI cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map(({ label, value, hint, icon: Icon, accent }) => (
          <Card key={label} hover className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {label}
                </p>
                <p className="mt-2 text-2xl font-extrabold text-slate-900 tabular-nums">
                  {value}
                </p>
                <p className="mt-1 text-xs text-slate-400">{hint}</p>
              </div>
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${accent}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </Card>
        ))}
      </section>

      {/* Budget & Savings Snapshot row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Monthly Budget card */}
        <Card className="p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Monthly Budget</h2>
              <p className="text-xs text-slate-500">{dashboard?.period?.label}</p>
            </div>
            <Link
              to="/budget"
              className="text-xs font-semibold text-brand-700 hover:text-brand-800 inline-flex items-center gap-1"
            >
              Manage <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {budget ? (
            <div className="space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
                  {formatINR(budget.spent_amount)}
                  <span className="text-sm font-medium text-slate-400">
                    {' '}
                    / {formatINR(budget.amount)}
                  </span>
                </span>
                <Badge
                  tone={
                    budget.usage_percentage >= 100
                      ? 'danger'
                      : budget.usage_percentage >= 75
                        ? 'warning'
                        : 'brand'
                  }
                >
                  {budget.usage_percentage}% used
                </Badge>
              </div>

              <div className="h-3 w-full rounded-full bg-brand-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    budget.usage_percentage >= 100
                      ? 'bg-rose-500'
                      : budget.usage_percentage >= 90
                        ? 'bg-orange-500'
                        : budget.usage_percentage >= 75
                          ? 'bg-amber-500'
                          : 'kp-gradient-btn'
                  }`}
                  style={{ width: `${Math.min(100, budget.usage_percentage)}%` }}
                />
              </div>

              <p className="text-xs text-slate-500">
                {budget.remaining_amount >= 0 ? (
                  <>
                    <strong className="text-slate-800">
                      {formatINR(budget.remaining_amount)}
                    </strong>{' '}
                    left to spend this month.
                  </>
                ) : (
                  <>
                    Exceeded budget by{' '}
                    <strong className="text-rose-600">
                      {formatINR(Math.abs(budget.remaining_amount))}
                    </strong>
                    .
                  </>
                )}
              </p>
            </div>
          ) : (
            <EmptyState
              icon={Wallet}
              title="No budget set yet"
              description="Set a monthly spending limit to unlock smart 75%, 90%, and 100% alerts."
              compact
              action={
                <Link to="/budget">
                  <Button size="sm" variant="subtle">
                    Set Monthly Budget
                  </Button>
                </Link>
              }
            />
          )}
        </Card>

        {/* Total Savings & Active Goals card */}
        <Card className="p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Savings Snapshot</h2>
              <p className="text-xs text-slate-500">Tracked separately from expenses</p>
            </div>
            <Link
              to="/savings"
              className="text-xs font-semibold text-brand-700 hover:text-brand-800 inline-flex items-center gap-1"
            >
              View Goals <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3.5">
              <div className="flex items-center gap-1.5 text-emerald-700 text-xs font-semibold">
                <PiggyBank className="h-4 w-4" />
                Total Saved
              </div>
              <p className="mt-1.5 text-xl font-extrabold text-emerald-900 tabular-nums">
                {formatINR(summary.total_savings)}
              </p>
            </div>
            <div className="rounded-xl bg-brand-50 border border-brand-100 p-3.5">
              <div className="flex items-center gap-1.5 text-brand-700 text-xs font-semibold">
                <Target className="h-4 w-4" />
                Active Goals
              </div>
              <p className="mt-1.5 text-xl font-extrabold text-brand-900 tabular-nums">
                {summary.active_goals_count || 0}
                <span className="text-xs font-medium text-brand-600 ml-1">
                  ({summary.completed_goals_count || 0} done)
                </span>
              </p>
            </div>
          </div>

          {goals.length > 0 ? (
            <div className="space-y-2.5">
              {goals.slice(0, 2).map((g) => (
                <div key={g.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 truncate">{g.name}</span>
                    <span className="text-slate-500 tabular-nums">
                      {formatINR(g.saved_amount, { whole: true })} /{' '}
                      {formatINR(g.target_amount, { whole: true })}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                      style={{ width: `${Math.min(100, g.completion_percentage)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              Start a goal like Laptop, Bike, or Vacation to plan daily savings.
            </p>
          )}
        </Card>
      </section>

      {/* Charts row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="p-6 lg:col-span-5">
          <h2 className="text-base font-bold text-slate-900">Category-wise Spending</h2>
          <p className="text-xs text-slate-500 mb-3">{dashboard?.period?.label} breakdown</p>
          <CategoryDoughnutChart data={categoryBreakdown} height={270} />
        </Card>

        <Card className="p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Monthly Spending Summary</h2>
              <p className="text-xs text-slate-500">Last 6 months trend</p>
            </div>
            <Link
              to="/analytics"
              className="text-xs font-semibold text-brand-700 hover:text-brand-800 inline-flex items-center gap-1"
            >
              All Charts <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <MonthlyBarChart data={monthlyTrend} height={270} />
        </Card>
      </section>

      {/* Recent Transactions */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900">Recent Transactions</h2>
            <p className="text-xs text-slate-500">Your latest logged expenses</p>
          </div>
          <Link
            to="/expenses"
            className="text-xs font-semibold text-brand-700 hover:text-brand-800 inline-flex items-center gap-1"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recent.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="No expenses recorded yet"
            description="Tap 'Add Expense' above to record your very first kharcha."
            action={
              <Button size="sm" onClick={() => setExpenseModalOpen(true)}>
                <Plus className="h-4 w-4" />
                Add First Expense
              </Button>
            }
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {recent.map((exp) => (
              <div
                key={exp.id}
                className="flex items-center gap-3.5 px-6 py-3.5 hover:bg-slate-50/80 transition-colors"
              >
                <CategoryIcon name={exp.category_icon} color={exp.category_color} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900 truncate">{exp.title}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {exp.category_name} • {exp.payment_method} • {formatDisplayDate(exp.expense_date)}
                  </p>
                </div>
                <p className="text-sm font-extrabold text-slate-900 tabular-nums shrink-0">
                  {formatINR(exp.amount)}
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>

      <ExpenseModal
        isOpen={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        onSubmit={handleAddExpense}
        categories={categories || []}
        loading={saving}
      />
    </div>
  );
}
