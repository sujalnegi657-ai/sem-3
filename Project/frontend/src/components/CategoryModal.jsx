import { useEffect, useState } from 'react';
import Modal from './ui/Modal.jsx';
import Button from './ui/Button.jsx';
import CategoryIcon from './CategoryIcon.jsx';
import { CATEGORY_COLORS, CATEGORY_ICONS } from '../utils/constants.js';

export default function CategoryModal({
  isOpen,
  onClose,
  onSubmit,
  category = null,
  loading = false,
}) {
  const isEditing = Boolean(category);

  const [form, setForm] = useState({
    name: '',
    icon: 'Tag',
    color: '#6D28D9',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (category) {
      setForm({
        name: category.name || '',
        icon: category.icon || 'Tag',
        color: category.color || '#6D28D9',
      });
    } else {
      setForm({ name: '', icon: 'Tag', color: '#7C3AED' });
    }
  }, [isOpen, category]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedName = form.name.trim();
    if (!trimmedName) return setError('Category name is required.');

    try {
      await onSubmit({
        name: trimmedName,
        icon: form.icon,
        color: form.color,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save category.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Category' : 'Create Custom Category'}
      subtitle="Personalize your expense categories with an icon and colour."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {/* Live preview */}
        <div className="flex items-center gap-3 rounded-2xl bg-slate-50 border border-slate-200/70 p-3.5">
          <CategoryIcon name={form.icon} color={form.color} size="lg" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Preview</p>
            <p className="text-base font-bold text-slate-900">
              {form.name.trim() || 'New Category'}
            </p>
          </div>
        </div>

        <div>
          <label className="kp-label" htmlFor="cat-name">
            Category Name *
          </label>
          <input
            id="cat-name"
            type="text"
            className="kp-input"
            placeholder="e.g. Subscriptions, Gym, Hostel Mess"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            maxLength={40}
            required
          />
        </div>

        <div>
          <label className="kp-label">Select Colour</label>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setForm({ ...form, color: hex })}
                className={`h-8 w-8 rounded-full transition-transform ${
                  form.color === hex ? 'scale-110 ring-2 ring-offset-2 ring-slate-900' : 'hover:scale-105'
                }`}
                style={{ backgroundColor: hex }}
                aria-label={`Select color ${hex}`}
              />
            ))}
          </div>
        </div>

        <div>
          <label className="kp-label">Select Icon</label>
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
            {CATEGORY_ICONS.map((iconName) => (
              <button
                key={iconName}
                type="button"
                onClick={() => setForm({ ...form, icon: iconName })}
                className={`flex items-center justify-center rounded-xl border p-1 transition-all ${
                  form.icon === iconName
                    ? 'border-brand-600 bg-brand-50 ring-2 ring-brand-500/20'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
                title={iconName}
              >
                <CategoryIcon
                  name={iconName}
                  color={form.icon === iconName ? form.color : '#64748B'}
                  size="sm"
                />
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            {isEditing ? 'Update Category' : 'Create Category'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
