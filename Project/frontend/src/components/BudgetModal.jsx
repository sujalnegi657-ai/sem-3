import { useEffect, useState } from 'react';
import Modal from './ui/Modal.jsx';
import Button from './ui/Button.jsx';
import { MONTH_NAMES } from '../utils/constants.js';

export default function BudgetModal({
  isOpen,
  onClose,
  onSubmit,
  month,
  year,
  initialAmount = '',
  loading = false,
}) {
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setAmount(initialAmount ? String(initialAmount) : '');
    setError('');
  }, [isOpen, initialAmount]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      return setError('Monthly budget must be greater than ₹0.');
    }

    try {
      await onSubmit({ month, year, amount: num });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save budget.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Set Monthly Budget"
      subtitle={`${MONTH_NAMES[(month || 1) - 1]} ${year}`}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label className="kp-label" htmlFor="budget-amount">
            Monthly Spending Limit (₹) *
          </label>
          <input
            id="budget-amount"
            type="number"
            step="0.01"
            min="1"
            className="kp-input tabular-nums"
            placeholder="e.g. 15000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[5000, 10000, 15000, 25000, 40000].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setAmount(String(val))}
                className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-brand-50 hover:text-brand-700 transition-colors"
              >
                ₹{val.toLocaleString('en-IN')}
              </button>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-500">
          You will receive automatic alerts when spending reaches <strong>75%</strong>,{' '}
          <strong>90%</strong>, and <strong>100%</strong> of your budget.
        </p>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            Save Budget
          </Button>
        </div>
      </form>
    </Modal>
  );
}
