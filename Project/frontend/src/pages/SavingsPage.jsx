import { useState } from 'react';
import {
  Plus,
  Target,
  PiggyBank,
  Pencil,
  Trash2,
  History,
  CheckCircle2,
  CalendarClock,
  AlertCircle,
} from 'lucide-react';
import { api } from '../services/api.js';
import { useFetch } from '../hooks/useFetch.js';
import { useToast } from '../context/ToastContext.jsx';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Badge from '../components/ui/Badge.jsx';
import Modal from '../components/ui/Modal.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import GoalModal from '../components/GoalModal.jsx';
import ContributionModal from '../components/ContributionModal.jsx';
import { formatDisplayDate, formatINR } from '../utils/formatters.js';

export default function SavingsPage() {
  const toast = useToast();
  const { data: goals, meta, loading, error, refetch } = useFetch(() => api.getGoals(), []);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [contribGoal, setContribGoal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [historyGoal, setHistoryGoal] = useState(null);
  const [historyItems, setHistoryItems] = useState([]);
  const [historyMeta, setHistoryMeta] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleSaveGoal = async (payload) => {
    setSubmitting(true);
    try {
      if (editingGoal) {
        await api.updateGoal(editingGoal.id, payload);
        toast.success('Savings goal updated!');
      } else {
        await api.createGoal(payload);
        toast.success('Savings goal created!');
      }
      setEditingGoal(null);
      refetch();
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddContribution = async (goalId, payload) => {
    setSubmitting(true);
    try {
      await api.addContribution(goalId, payload);
      toast.success(`Added ${formatINR(payload.amount)} to your savings goal!`);
      refetch();
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleComplete = async (goal) => {
    try {
      await api.updateGoal(goal.id, { is_completed: !goal.is_completed });
      toast.success(goal.is_completed ? 'Goal reopened.' : 'Goal marked as completed!');
      refetch();
    } catch (err) {
      toast.error(err.message || 'Could not update goal status.');
    }
  };

  const handleDeleteGoal = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteGoal(deleteTarget.id);
      toast.success('Savings goal deleted.');
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      toast.error(err.message || 'Could not delete goal.');
    } finally {
      setDeleting(false);
    }
  };

  const openHistory = async (goal) => {
    setHistoryGoal(goal);
    setHistoryLoading(true);
    setHistoryItems([]);
    try {
      const res = await api.getContributions(goal.id);
      setHistoryItems(res?.data || []);
      setHistoryMeta(res?.meta || null);
    } catch (err) {
      toast.error(err.message || 'Could not load contribution history.');
    } finally {
      setHistoryLoading(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading savings goals..." />;

  const goalList = goals || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Savings Planner
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track multiple financial goals separately from your daily expenses.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingGoal(null);
            setGoalModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New Savings Goal
        </Button>
      </div>

      {/* Overview cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total Saved
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-emerald-700 tabular-nums">
            {formatINR(meta?.total_saved || 0)}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total Goal Target
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-slate-900 tabular-nums">
            {formatINR(meta?.total_target || 0)}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Active / Completed
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-brand-700 tabular-nums">
            {meta?.active_count || 0}{' '}
            <span className="text-sm font-semibold text-slate-400">
              / {meta?.completed_count || 0} done
            </span>
          </p>
        </Card>
      </div>

      {error && (
        <Card className="p-5 border-rose-200 bg-rose-50 text-sm text-rose-700">{error}</Card>
      )}

      {/* Goals Grid */}
      {goalList.length === 0 ? (
        <Card className="p-8">
          <EmptyState
            icon={Target}
            title="Create your first savings goal"
            description="Plan for a new Laptop, Bike, Vacation, or Phone. Kharcha Pani calculates exactly how much to save every day, week, and month."
            action={
              <Button
                onClick={() => {
                  setEditingGoal(null);
                  setGoalModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" /> Create Goal
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {goalList.map((goal) => (
            <Card key={goal.id} hover className="p-6 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg font-extrabold text-slate-900 truncate">{goal.name}</h3>
                    {goal.is_completed ? (
                      <Badge tone="success">
                        <CheckCircle2 className="h-3 w-3" /> Completed
                      </Badge>
                    ) : goal.is_past_due ? (
                      <Badge tone="danger">
                        <AlertCircle className="h-3 w-3" /> Target Date Passed
                      </Badge>
                    ) : (
                      <Badge tone="brand">
                        <CalendarClock className="h-3 w-3" /> {goal.days_remaining}d left
                      </Badge>
                    )}
                  </div>
                  {goal.description && (
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{goal.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => {
                      setEditingGoal(goal);
                      setGoalModalOpen(true);
                    }}
                    className="rounded-lg p-2 text-slate-400 hover:bg-brand-50 hover:text-brand-700 transition-colors"
                    title="Edit goal"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setDeleteTarget(goal)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                    title="Delete goal"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Progress bar */}
              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <p className="text-xl font-extrabold text-slate-900 tabular-nums">
                    {formatINR(goal.saved_amount)}
                    <span className="text-xs font-semibold text-slate-400">
                      {' '}
                      of {formatINR(goal.target_amount)}
                    </span>
                  </p>
                  <span className="text-sm font-extrabold text-brand-700 tabular-nums">
                    {goal.completion_percentage}%
                  </span>
                </div>
                <div className="h-3 w-full rounded-full bg-brand-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      goal.is_completed ? 'bg-emerald-500' : 'kp-gradient-btn'
                    }`}
                    style={{ width: `${Math.min(100, goal.completion_percentage)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    Remaining:{' '}
                    <strong className="text-slate-800 tabular-nums">
                      {formatINR(goal.remaining_amount)}
                    </strong>
                  </span>
                  <span>Target: {formatDisplayDate(goal.target_date)}</span>
                </div>
              </div>

              {/* Auto-calculated schedule */}
              {!goal.is_completed && (
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-surface border border-slate-200/70 p-2.5">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Daily</p>
                    <p className="text-sm font-extrabold text-brand-800 tabular-nums mt-0.5">
                      {formatINR(goal.required_daily, { whole: true })}
                    </p>
                  </div>
                  <div className="rounded-xl bg-surface border border-slate-200/70 p-2.5">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Weekly</p>
                    <p className="text-sm font-extrabold text-brand-800 tabular-nums mt-0.5">
                      {formatINR(goal.required_weekly, { whole: true })}
                    </p>
                  </div>
                  <div className="rounded-xl bg-surface border border-slate-200/70 p-2.5">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Monthly</p>
                    <p className="text-sm font-extrabold text-brand-800 tabular-nums mt-0.5">
                      {formatINR(goal.required_monthly, { whole: true })}
                    </p>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2 pt-1 mt-auto">
                <Button size="sm" onClick={() => setContribGoal(goal)}>
                  <PiggyBank className="h-4 w-4" /> Add Money
                </Button>
                <Button size="sm" variant="secondary" onClick={() => openHistory(goal)}>
                  <History className="h-4 w-4" /> History
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleToggleComplete(goal)}
                  className="ml-auto"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {goal.is_completed ? 'Reopen' : 'Mark Done'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modals */}
      <GoalModal
        isOpen={goalModalOpen}
        onClose={() => {
          setGoalModalOpen(false);
          setEditingGoal(null);
        }}
        onSubmit={handleSaveGoal}
        goal={editingGoal}
        loading={submitting}
      />

      <ContributionModal
        isOpen={Boolean(contribGoal)}
        onClose={() => setContribGoal(null)}
        onSubmit={handleAddContribution}
        goal={contribGoal}
        loading={submitting}
      />

      <Modal
        isOpen={Boolean(historyGoal)}
        onClose={() => setHistoryGoal(null)}
        title="Contribution History"
        subtitle={historyGoal ? historyGoal.name : ''}
      >
        {historyLoading ? (
          <LoadingSpinner label="Loading deposits..." />
        ) : (
          <div className="space-y-4">
            {historyMeta && (
              <div className="rounded-xl bg-brand-50 border border-brand-100 p-3.5 text-xs flex justify-between items-center">
                <span className="text-slate-600">
                  Initial Saved:{' '}
                  <strong className="text-slate-900 tabular-nums">
                    {formatINR(historyMeta.initial_amount)}
                  </strong>
                </span>
                <span className="text-brand-800 font-bold tabular-nums">
                  Total: {formatINR(historyMeta.saved_amount)}
                </span>
              </div>
            )}

            {historyItems.length === 0 ? (
              <EmptyState
                icon={History}
                title="No contributions logged yet"
                description="Use 'Add Money' to start recording deposits toward this goal."
                compact
              />
            ) : (
              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {historyItems.map((entry) => (
                  <div key={entry.id} className="flex items-center justify-between py-3 gap-3">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {entry.note || 'Savings deposit'}
                      </p>
                      <p className="text-xs text-slate-400">
                        {formatDisplayDate(entry.contribution_date)}
                      </p>
                    </div>
                    <p className="text-sm font-extrabold text-emerald-700 tabular-nums">
                      + {formatINR(entry.amount)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteGoal}
        title="Delete Savings Goal"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.name}" and its entire contribution history?`
            : ''
        }
        loading={deleting}
      />
    </div>
  );
}
