import { useEffect, useState } from 'react';
import Modal from './ui/Modal.jsx';
import Button from './ui/Button.jsx';
import { formatINR, getTodayInputDate } from '../utils/formatters.js';

export default function ContributionModal({
  isOpen,
  onClose,
  onSubmit,
  goal,
  loading = false,
}) {
  const [amount, setAmount] = useState('');
  const [contributionDate, setContributionDate] = useState(getTodayInputDate());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setAmount('');
    setContributionDate(getTodayInputDate());
    setNote('');
    setError('');
  }, [isOpen, goal]);

  if (!goal) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      return setError('Contribution amount must be greater than ₹0.');
    }

    try {
      await onSubmit(goal.id, {
        amount: num,
        contribution_date: contributionDate,
        note: note.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not record contribution.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Money to Goal"
      subtitle={`${goal.name} • Remaining: ${formatINR(goal.remaining_amount)}`}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <div className="rounded-xl bg-emerald-50 border border-emerald-200/80 px-3.5 py-2.5 text-xs text-emerald-800">
          Savings contributions are tracked separately from your daily expenses so your spending charts stay accurate.
        </div>

        <div>
          <label className="kp-label" htmlFor="contrib-amount">
            Amount Saved (₹) *
          </label>
          <input
            id="contrib-amount"
            type="number"
            step="0.01"
            min="1"
            className="kp-input tabular-nums"
            placeholder="e.g. 500"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          {goal.required_daily > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[
                { label: 'Daily target', val: Math.ceil(goal.required_daily) },
                { label: 'Weekly target', val: Math.ceil(goal.required_weekly) },
                { label: '₹1,000', val: 1000 },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => setAmount(String(chip.val))}
                  className="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700 hover:bg-brand-100 transition-colors"
                >
                  {chip.label} ({formatINR(chip.val, { whole: true })})
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="kp-label" htmlFor="contrib-date">
            Date *
          </label>
          <input
            id="contrib-date"
            type="date"
            className="kp-input"
            value={contributionDate}
            onChange={(e) => setContributionDate(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="kp-label" htmlFor="contrib-note">
            Note (Optional)
          </label>
          <input
            id="contrib-note"
            type="text"
            className="kp-input"
            placeholder="e.g. Pocket money, Freelance payout"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={300}
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            Save Contribution
          </Button>
        </div>
      </form>
    </Modal>
  );
}
