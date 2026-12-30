import { useState } from 'react';
import { Wallet, Pencil, Plus, CheckCircle2, AlertTriangle, AlertOctagon } from 'lucide-react';
import { api } from '../services/api.js';
import { useFetch } from '../hooks/useFetch.js';
import { useToast } from '../context/ToastContext.jsx';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Badge from '../components/ui/Badge.jsx';
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import BudgetAlerts from '../components/BudgetAlerts.jsx';
import BudgetModal from '../components/BudgetModal.jsx';
import BudgetUsageChart from '../components/charts/BudgetUsageChart.jsx';
import { MONTH_NAMES } from '../utils/constants.js';
import { formatINR } from '../utils/formatters.js';

export default function BudgetPage() {
  const toast = useToast();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const yearOptions = [now.getFullYear(), now.getFullYear() - 1, now.getFullYear() + 1];

  const {
    data: budgets,
    loading,
    error,
    refetch,
  } = useFetch(() => api.getBudgets({ month, year }), [month, year]);

  const { data: allBudgets, refetch: refetchHistory } = useFetch(() => api.getBudgets(), []);

  const currentBudget = budgets?.[0] || null;

  const handleSaveBudget = async (payload) => {
    setSaving(true);
    try {
      if (currentBudget) {
        await api.updateBudget(currentBudget.id, { amount: payload.amount });
        toast.success('Monthly budget updated!');
      } else {
        await api.saveBudget(payload);
        toast.success('Monthly budget saved!');
      }
      refetch();
      refetchHistory();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Monthly Budget</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Set spending limits and get automatic alerts at 75%, 90%, and 100%.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            className="kp-input py-2 w-36"
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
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
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <Button onClick={() => setModalOpen(true)}>
            {currentBudget ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {currentBudget ? 'Edit Budget' : 'Set Budget'}
          </Button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading monthly budget..." />
      ) : error ? (
        <Card className="p-6 text-sm text-rose-600 font-semibold">{error}</Card>
      ) : currentBudget ? (
        <>
          <BudgetAlerts budget={currentBudget} />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="p-6 lg:col-span-5">
              <h2 className="text-base font-bold text-slate-900">
                {MONTH_NAMES[month - 1]} {year} Gauge
              </h2>
              <p className="text-xs text-slate-500 mb-2">Live budget usage</p>
              <BudgetUsageChart budget={currentBudget} height={260} />
            </Card>

            <Card className="p-6 lg:col-span-7 flex flex-col justify-between gap-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-2xl bg-brand-50 border border-brand-100 p-4">
                  <p className="text-xs font-semibold uppercase text-brand-700">Total Budget</p>
                  <p className="mt-1.5 text-2xl font-extrabold text-brand-900 tabular-nums">
                    {formatINR(currentBudget.amount)}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4">
                  <p className="text-xs font-semibold uppercase text-slate-600">Spent So Far</p>
                  <p className="mt-1.5 text-2xl font-extrabold text-slate-900 tabular-nums">
                    {formatINR(currentBudget.spent_amount)}
                  </p>
                </div>
                <div
                  className={`rounded-2xl border p-4 ${
                    currentBudget.remaining_amount >= 0
                      ? 'bg-emerald-50 border-emerald-100'
                      : 'bg-rose-50 border-rose-200'
                  }`}
                >
                  <p
                    className={`text-xs font-semibold uppercase ${
                      currentBudget.remaining_amount >= 0 ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {currentBudget.remaining_amount >= 0 ? 'Remaining' : 'Over By'}
                  </p>
                  <p
                    className={`mt-1.5 text-2xl font-extrabold tabular-nums ${
                      currentBudget.remaining_amount >= 0 ? 'text-emerald-900' : 'text-rose-900'
                    }`}
                  >
                    {formatINR(Math.abs(currentBudget.remaining_amount))}
                  </p>
                </div>
              </div>

              {/* Warning thresholds guide */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                  Alert Thresholds
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div
                    className={`flex items-center gap-2 rounded-xl border p-3 ${
                      currentBudget.usage_percentage >= 75
                        ? 'bg-amber-50 border-amber-300 text-amber-800 font-semibold'
                        : 'bg-white border-slate-200 text-slate-500'
                    }`}
                  >
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>75% • Heads-up</span>
                  </div>
                  <div
                    className={`flex items-center gap-2 rounded-xl border p-3 ${
                      currentBudget.usage_percentage >= 90
                        ? 'bg-orange-50 border-orange-300 text-orange-800 font-semibold'
                        : 'bg-white border-slate-200 text-slate-500'
                    }`}
                  >
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>90% • Critical</span>
                  </div>
                  <div
                    className={`flex items-center gap-2 rounded-xl border p-3 ${
                      currentBudget.usage_percentage >= 100
                        ? 'bg-rose-50 border-rose-300 text-rose-800 font-semibold'
                        : 'bg-white border-slate-200 text-slate-500'
                    }`}
                  >
                    <AlertOctagon className="h-4 w-4 shrink-0" />
                    <span>100% • Exceeded</span>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </>
      ) : (
        <Card className="p-8">
          <EmptyState
            icon={Wallet}
            title={`No budget set for ${MONTH_NAMES[month - 1]} ${year}`}
            description="Create a monthly spending limit to stay on top of your finances and receive smart alerts."
            action={
              <Button onClick={() => setModalOpen(true)}>
                <Plus className="h-4 w-4" /> Set {MONTH_NAMES[month - 1]} Budget
              </Button>
            }
          />
        </Card>
      )}

      {/* Budget history */}
      {allBudgets && allBudgets.length > 0 && (
        <Card className="overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">Budget History</h2>
            <p className="text-xs text-slate-500">All monthly limits you have configured</p>
          </div>
          <div className="divide-y divide-slate-100">
            {allBudgets.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 text-sm"
              >
                <div>
                  <p className="font-bold text-slate-900">
                    {MONTH_NAMES[b.month - 1]} {b.year}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    Spent {formatINR(b.spent_amount)} of {formatINR(b.amount)}
                  </p>
                </div>
                <Badge
                  tone={
                    b.usage_percentage >= 100
                      ? 'danger'
                      : b.usage_percentage >= 75
                        ? 'warning'
                        : 'success'
                  }
                >
                  {b.usage_percentage < 75 && <CheckCircle2 className="h-3 w-3" />}
                  {b.usage_percentage}% used
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      <BudgetModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveBudget}
        month={month}
        year={year}
        initialAmount={currentBudget?.amount || ''}
        loading={saving}
      />
    </div>
  );
}
