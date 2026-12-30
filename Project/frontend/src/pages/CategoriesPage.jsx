import { useState } from 'react';
import { Plus, Pencil, Trash2, Tags, Shield } from 'lucide-react';
import { api } from '../services/api.js';
import { useFetch } from '../hooks/useFetch.js';
import { useToast } from '../context/ToastContext.jsx';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Badge from '../components/ui/Badge.jsx';
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import CategoryIcon from '../components/CategoryIcon.jsx';
import CategoryModal from '../components/CategoryModal.jsx';

export default function CategoriesPage() {
  const toast = useToast();
  const { data: categories, loading, error, refetch } = useFetch(() => api.getCategories(), []);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (editing) {
        await api.updateCategory(editing.id, payload);
        toast.success('Category updated.');
      } else {
        await api.createCategory(payload);
        toast.success('Custom category created!');
      }
      setEditing(null);
      refetch();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteCategory(deleteTarget.id);
      toast.success('Category deleted. Historical expenses were kept safe.');
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      toast.error(err.message || 'Could not delete category.');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading categories..." />;

  const list = categories || [];
  const defaultCats = list.filter((c) => c.is_default);
  const customCats = list.filter((c) => !c.is_default);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Categories</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Organize expenses with icons and colours. Deleting a custom category never deletes past expenses.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New Category
        </Button>
      </div>

      {error && (
        <Card className="p-5 border-rose-200 bg-rose-50 text-sm text-rose-700">{error}</Card>
      )}

      {/* Custom Categories */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Tags className="h-4 w-4 text-brand-700" />
          <h2 className="text-base font-bold text-slate-900">
            Custom Categories ({customCats.length})
          </h2>
        </div>

        {customCats.length === 0 ? (
          <Card className="p-6 text-center">
            <p className="text-sm font-semibold text-slate-700">No custom categories yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Create categories like Subscriptions, Hostel Mess, Gym, or Books.
            </p>
            <Button
              size="sm"
              variant="subtle"
              className="mt-3"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" /> Create Custom Category
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {customCats.map((cat) => (
              <Card key={cat.id} hover className="p-4 flex items-center gap-3.5">
                <CategoryIcon name={cat.icon} color={cat.color} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900 truncate">{cat.name}</p>
                  <p className="text-xs text-slate-500">
                    {cat.expense_count || 0} expense{cat.expense_count === 1 ? '' : 's'}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setEditing(cat);
                      setModalOpen(true);
                    }}
                    className="rounded-lg p-2 text-slate-400 hover:bg-brand-50 hover:text-brand-700 transition-colors"
                    title="Edit category"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setDeleteTarget(cat)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                    title="Delete category"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Default Categories */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-slate-500" />
          <h2 className="text-base font-bold text-slate-900">
            Default Categories ({defaultCats.length})
          </h2>
          <Badge tone="neutral">Protected</Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {defaultCats.map((cat) => (
            <Card key={cat.id} hover className="p-4 flex items-center gap-3.5">
              <CategoryIcon name={cat.icon} color={cat.color} size="lg" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900 truncate">{cat.name}</p>
                <p className="text-xs text-slate-500">
                  {cat.expense_count || 0} expense{cat.expense_count === 1 ? '' : 's'}
                </p>
              </div>
              <button
                onClick={() => {
                  setEditing(cat);
                  setModalOpen(true);
                }}
                className="rounded-lg p-2 text-slate-400 hover:bg-brand-50 hover:text-brand-700 transition-colors"
                title="Rename or customize"
              >
                <Pencil className="h-4 w-4" />
              </button>
            </Card>
          ))}
        </div>
      </section>

      <CategoryModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSave}
        category={editing}
        loading={saving}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Custom Category"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.name}"? ${
                deleteTarget.expense_count > 0
                  ? `Your ${deleteTarget.expense_count} existing expense(s) will be preserved safely with their original category label.`
                  : 'No expenses currently use this category.'
              }`
            : ''
        }
        loading={deleting}
      />
    </div>
  );
}
