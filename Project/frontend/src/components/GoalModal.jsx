import { useEffect, useMemo, useState } from 'react';
import Modal from './ui/Modal.jsx';
import Button from './ui/Button.jsx';
import { GOAL_SUGGESTIONS } from '../utils/constants.js';
import { calculateGoalMetrics } from '../utils/calculations.js';
import { formatINR } from '../utils/formatters.js';

function getDefaultTargetDate() {
  const d = new Date();
  d.setMonth(d.getMonth() + 6);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function GoalModal({
  isOpen,
  onClose,
  onSubmit,
  goal = null,
  loading = false,
}) {
  const isEditing = Boolean(goal);

  const [form, setForm] = useState({
    name: '',
    target_amount: '',
    saved_amount: '0',
    target_date: getDefaultTargetDate(),
    description: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (goal) {
      setForm({
        name: goal.name || '',
        target_amount: String(goal.target_amount ?? ''),
        saved_amount: String(goal.saved_amount ?? 0),
        target_date: goal.target_date || getDefaultTargetDate(),
        description: goal.description || '',
      });
    } else {
      setForm({
        name: '',
        target_amount: '',
        saved_amount: '0',
        target_date: getDefaultTargetDate(),
        description: '',
      });
    }
  }, [isOpen, goal]);

  const preview = useMemo(
    () =>
      calculateGoalMetrics({
        targetAmount: form.target_amount,
        savedAmount: form.saved_amount,
        targetDate: form.target_date,
      }),
    [form.target_amount, form.saved_amount, form.target_date]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const targetNum = Number(form.target_amount);
    const savedNum = Number(form.saved_amount || 0);

    if (!form.name.trim()) return setError('Please enter a goal name.');
    if (!Number.isFinite(targetNum) || targetNum <= 0) {
      return setError('Target amount must be greater than ₹0.');
    }
    if (!Number.isFinite(savedNum) || savedNum < 0) {
      return setError('Already saved amount cannot be negative.');
    }
    if (!form.target_date) return setError('Please choose a target date.');

    try {
      await onSubmit({
        name: form.name.trim(),
        target_amount: targetNum,
        saved_amount: savedNum,
        target_date: form.target_date,
        description: form.description.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save savings goal.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Savings Goal' : 'Create Savings Goal'}
      subtitle="See how much to save daily, weekly, and monthly automatically."
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {!isEditing && (
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-2">
              Quick Ideas
            </p>
            <div className="flex flex-wrap gap-1.5">
              {GOAL_SUGGESTIONS.map((s) => (
                <button
                  key={s.name}
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      name: s.name,
                      target_amount: String(s.target),
                      description: s.description,
                    }))
                  }
                  className="rounded-full border border-brand-200 bg-brand-50/60 px-3 py-1 text-xs font-medium text-brand-700 hover:bg-brand-100 transition-colors"
                >
                  {s.name} ({formatINR(s.target, { whole: true })})
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="kp-label" htmlFor="goal-name">
            Goal Name *
          </label>
          <input
            id="goal-name"
            type="text"
            className="kp-input"
            placeholder="e.g. New Laptop, Goa Trip, Bike"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            maxLength={100}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="kp-label" htmlFor="goal-target">
              Target Amount (₹) *
            </label>
            <input
              id="goal-target"
              type="number"
              step="0.01"
              min="1"
              className="kp-input tabular-nums"
              placeholder="e.g. 60000"
              value={form.target_amount}
              onChange={(e) => setForm({ ...form, target_amount: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="kp-label" htmlFor="goal-saved">
              Already Saved (₹)
            </label>
            <input
              id="goal-saved"
              type="number"
              step="0.01"
              min="0"
              className="kp-input tabular-nums"
              placeholder="0"
              value={form.saved_amount}
              onChange={(e) => setForm({ ...form, saved_amount: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label className="kp-label" htmlFor="goal-date">
            Target Date *
          </label>
          <input
            id="goal-date"
            type="date"
            className="kp-input"
            value={form.target_date}
            onChange={(e) => setForm({ ...form, target_date: e.target.value })}
            required
          />
          {preview.isPastDue && (
            <p className="mt-1 text-xs font-medium text-amber-600">
              Note: This target date is in the past. Update it for a realistic savings schedule.
            </p>
          )}
        </div>

        <div>
          <label className="kp-label" htmlFor="goal-desc">
            Description (Optional)
          </label>
          <textarea
            id="goal-desc"
            rows={2}
            className="kp-input resize-none"
            placeholder="Why does this goal matter to you?"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            maxLength={500}
          />
        </div>

        {/* Live savings breakdown preview */}
        {Number(form.target_amount) > 0 && (
          <div className="rounded-2xl bg-brand-50/70 border border-brand-100 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wide text-brand-800">
                {preview.isCompleted ? 'Goal Already Reached!' : 'Live Savings Plan'}
              </span>
              <span className="text-xs font-bold text-brand-700 tabular-nums">
                {preview.percentage}% complete
              </span>
            </div>
            {preview.isCompleted ? (
              <p className="text-xs text-emerald-700 font-medium">
                You already have enough saved for this goal. Remaining: ₹0.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2 text-center mt-2">
                <div className="rounded-xl bg-white p-2.5 border border-brand-100/80">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">Daily</p>
                  <p className="text-sm font-bold text-brand-800 tabular-nums mt-0.5">
                    {formatINR(preview.requiredDaily, { whole: true })}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-2.5 border border-brand-100/80">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">Weekly</p>
                  <p className="text-sm font-bold text-brand-800 tabular-nums mt-0.5">
                    {formatINR(preview.requiredWeekly, { whole: true })}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-2.5 border border-brand-100/80">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">Monthly</p>
                  <p className="text-sm font-bold text-brand-800 tabular-nums mt-0.5">
                    {formatINR(preview.requiredMonthly, { whole: true })}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            {isEditing ? 'Save Goal' : 'Create Goal'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
