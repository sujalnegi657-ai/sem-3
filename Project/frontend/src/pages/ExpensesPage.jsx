import { useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ReceiptText,
  Filter,
  ArrowUpDown,
} from 'lucide-react';
import { api } from '../services/api.js';
import { useFetch } from '../hooks/useFetch.js';
import { useToast } from '../context/ToastContext.jsx';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Badge from '../components/ui/Badge.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import CategoryIcon from '../components/CategoryIcon.jsx';
import ExpenseModal from '../components/ExpenseModal.jsx';
import { PAYMENT_METHODS } from '../utils/constants.js';
import { formatDisplayDate, formatINR } from '../utils/formatters.js';

export default function ExpensesPage() {
  const toast = useToast();

  const [filters, setFilters] = useState({
    search: '',
    category_id: 'all',
    payment_method: 'all',
    start_date: '',
    end_date: '',
    sort_by: 'date',
    sort_order: 'desc',
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { data: categories } = useFetch(() => api.getCategories(), []);
  const {
    data: expenses,
    meta,
    loading,
    error,
    refetch,
  } = useFetch(
    () => api.getExpenses(filters),
    [
      filters.search,
      filters.category_id,
      filters.payment_method,
      filters.start_date,
      filters.end_date,
      filters.sort_by,
      filters.sort_order,
    ]
  );

  const handleSave = async (payload) => {
    setSubmitting(true);
    try {
      if (editingExpense) {
        await api.updateExpense(editingExpense.id, payload);
        toast.success('Expense updated successfully.');
      } else {
        await api.createExpense(payload);
        toast.success('Expense added successfully.');
      }
      setEditingExpense(null);
      refetch();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteExpense(deleteTarget.id);
      toast.success('Expense deleted.');
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      toast.error(err.message || 'Could not delete expense.');
    } finally {
      setDeleting(false);
    }
  };

  const resetFilters = () => {
    setFilters({
      search: '',
      category_id: 'all',
      payment_method: 'all',
      start_date: '',
      end_date: '',
      sort_by: 'date',
      sort_order: 'desc',
    });
  };

  const hasActiveFilters =
    filters.search ||
    filters.category_id !== 'all' ||
    filters.payment_method !== 'all' ||
    filters.start_date ||
    filters.end_date;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Expenses</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Search, filter, edit, and manage all your daily spending records.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingExpense(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Expense
        </Button>
      </div>

      {/* Filters card */}
      <Card className="p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5" /> Search & Filters
          </p>
          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="text-xs font-semibold text-brand-700 hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              className="kp-input pl-9"
              placeholder="Search title, category, or note..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
          </div>

          <select
            className="kp-input"
            value={filters.category_id}
            onChange={(e) => setFilters({ ...filters, category_id: e.target.value })}
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {(categories || []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            <option value="uncategorized">Deleted Category</option>
          </select>

          <select
            className="kp-input"
            value={filters.payment_method}
            onChange={(e) => setFilters({ ...filters, payment_method: e.target.value })}
            aria-label="Filter by payment method"
          >
            <option value="all">All Payments</option>
            {PAYMENT_METHODS.map((pm) => (
              <option key={pm} value={pm}>
                {pm}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5">
            <select
              className="kp-input"
              value={`${filters.sort_by}_${filters.sort_order}`}
              onChange={(e) => {
                const [sort_by, sort_order] = e.target.value.split('_');
                setFilters({ ...filters, sort_by, sort_order });
              }}
              aria-label="Sort expenses"
            >
              <option value="date_desc">Newest First</option>
              <option value="date_asc">Oldest First</option>
              <option value="amount_desc">Highest Amount</option>
              <option value="amount_asc">Lowest Amount</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div>
            <label className="text-[11px] font-semibold text-slate-500 mb-1 block">From Date</label>
            <input
              type="date"
              className="kp-input py-2 text-xs"
              value={filters.start_date}
              onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-500 mb-1 block">To Date</label>
            <input
              type="date"
              className="kp-input py-2 text-xs"
              value={filters.end_date}
              onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2 flex items-end justify-start sm:justify-end">
            <div className="rounded-xl bg-brand-50 border border-brand-100 px-4 py-2 text-xs flex items-center gap-3">
              <span className="text-slate-600">
                <strong className="text-slate-900">{meta?.count ?? 0}</strong> records
              </span>
              <span className="h-3.5 w-px bg-brand-200" />
              <span className="text-slate-600">
                Total:{' '}
                <strong className="text-brand-800 tabular-nums">
                  {formatINR(meta?.total_amount ?? 0)}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* Expenses table / list */}
      <Card className="overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Fetching expenses..." />
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-sm text-rose-600 font-semibold">{error}</p>
            <Button variant="secondary" size="sm" className="mt-3" onClick={refetch}>
              Retry
            </Button>
          </div>
        ) : !expenses || expenses.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title={hasActiveFilters ? 'No matching expenses' : 'No expenses added yet'}
            description={
              hasActiveFilters
                ? 'Try clearing or adjusting your search filters.'
                : 'Start tracking your daily spending by adding your first expense.'
            }
            action={
              hasActiveFilters ? (
                <Button variant="secondary" size="sm" onClick={resetFilters}>
                  Clear Filters
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => {
                    setEditingExpense(null);
                    setModalOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" /> Add Expense
                </Button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Expense</th>
                  <th className="px-4 py-3.5 hidden sm:table-cell">Category</th>
                  <th className="px-4 py-3.5 hidden md:table-cell">Date</th>
                  <th className="px-4 py-3.5 hidden lg:table-cell">Payment</th>
                  <th className="px-4 py-3.5 text-right">
                    <span className="inline-flex items-center gap-1">
                      Amount <ArrowUpDown className="h-3 w-3" />
                    </span>
                  </th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {expenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-brand-50/30 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <CategoryIcon
                          name={exp.category_icon}
                          color={exp.category_color}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 truncate max-w-[180px] sm:max-w-[260px]">
                            {exp.title}
                          </p>
                          <p className="text-xs text-slate-400 truncate max-w-[200px] sm:hidden">
                            {exp.category_name} • {formatDisplayDate(exp.expense_date)}
                          </p>
                          {exp.description && (
                            <p className="text-xs text-slate-400 truncate max-w-[260px] hidden sm:block">
                              {exp.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 hidden sm:table-cell">
                      <Badge tone={exp.category_deleted ? 'neutral' : 'brand'}>
                        {exp.category_name}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap hidden md:table-cell">
                      {formatDisplayDate(exp.expense_date)}
                    </td>
                    <td className="px-4 py-3.5 hidden lg:table-cell">
                      <Badge tone="neutral">{exp.payment_method}</Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right font-extrabold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatINR(exp.amount)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => {
                            setEditingExpense(exp);
                            setModalOpen(true);
                          }}
                          className="rounded-lg p-2 text-slate-400 hover:bg-brand-50 hover:text-brand-700 transition-colors"
                          title="Edit expense"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(exp)}
                          className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                          title="Delete expense"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <ExpenseModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingExpense(null);
        }}
        onSubmit={handleSave}
        categories={categories || []}
        expense={editingExpense}
        loading={submitting}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Expense"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}" (${formatINR(deleteTarget.amount)})? This action cannot be undone.`
            : ''
        }
        loading={deleting}
      />
    </div>
  );
}
