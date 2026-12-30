import { useEffect, useState } from 'react';
import Modal from './ui/Modal.jsx';
import Button from './ui/Button.jsx';
import { PAYMENT_METHODS } from '../utils/constants.js';
import { getTodayInputDate } from '../utils/formatters.js';

export default function ExpenseModal({
  isOpen,
  onClose,
  onSubmit,
  categories = [],
  expense = null,
  loading = false,
}) {
  const isEditing = Boolean(expense);

  const [form, setForm] = useState({
    title: '',
    amount: '',
    category_id: '',
    expense_date: getTodayInputDate(),
    payment_method: 'UPI',
    description: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (expense) {
      setForm({
        title: expense.title || '',
        amount: String(expense.amount ?? ''),
        category_id: expense.category_id || '',
        expense_date: expense.expense_date || getTodayInputDate(),
        payment_method: expense.payment_method || 'UPI',
        description: expense.description || '',
      });
    } else {
      setForm({
        title: '',
        amount: '',
        category_id: categories[0]?.id || '',
        expense_date: getTodayInputDate(),
        payment_method: 'UPI',
        description: '',
      });
    }
  }, [isOpen, expense, categories]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedTitle = form.title.trim();
    const numericAmount = Number(form.amount);

    if (!trimmedTitle) return setError('Please enter an expense title.');
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return setError('Amount must be greater than ₹0.');
    }
    if (!form.expense_date) return setError('Please pick a date.');

    try {
      await onSubmit({
        title: trimmedTitle,
        amount: numericAmount,
        category_id: form.category_id || null,
        expense_date: form.expense_date,
        payment_method: form.payment_method,
        description: form.description.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save expense.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Expense' : 'Add New Expense'}
      subtitle="Keep track of every rupee you spend."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label className="kp-label" htmlFor="exp-title">
            Title *
          </label>
          <input
            id="exp-title"
            type="text"
            className="kp-input"
            placeholder="e.g. Canteen Lunch, Metro Pass, Electricity Bill"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            maxLength={120}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="kp-label" htmlFor="exp-amount">
              Amount (₹) *
            </label>
            <input
              id="exp-amount"
              type="number"
              step="0.01"
              min="0.01"
              className="kp-input tabular-nums"
              placeholder="e.g. 250"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="kp-label" htmlFor="exp-date">
              Date *
            </label>
            <input
              id="exp-date"
              type="date"
              className="kp-input"
              value={form.expense_date}
              onChange={(e) => setForm({ ...form, expense_date: e.target.value })}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="kp-label" htmlFor="exp-category">
              Category
            </label>
            <select
              id="exp-category"
              className="kp-input"
              value={form.category_id}
              onChange={(e) => setForm({ ...form, category_id: e.target.value })}
            >
              {categories.length === 0 && <option value="">Others</option>}
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="kp-label" htmlFor="exp-method">
              Payment Method
            </label>
            <select
              id="exp-method"
              className="kp-input"
              value={form.payment_method}
              onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
            >
              {PAYMENT_METHODS.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="kp-label" htmlFor="exp-desc">
            Description (Optional)
          </label>
          <textarea
            id="exp-desc"
            rows={2}
            className="kp-input resize-none"
            placeholder="Add any extra note (e.g. split with roommate)"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            maxLength={500}
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            {isEditing ? 'Save Changes' : 'Add Expense'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
