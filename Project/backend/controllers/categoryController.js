import {
  DEFAULT_CATEGORIES,
  createHttpError,
  isValidHexColor,
  isValidUuid,
  sanitizeText,
} from '../utils/validators.js';

/**
 * GET /api/categories
 * Lists all categories belonging to the logged-in user.
 */
export async function listCategories(req, res) {
  const { supabase, user } = req;

  let { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('user_id', user.id)
    .order('is_default', { ascending: false })
    .order('name', { ascending: true });

  if (error) throw error;

  // Fallback seeding if a user somehow has zero categories
  if (!data || data.length === 0) {
    const defaults = DEFAULT_CATEGORIES.map((cat) => ({
      user_id: user.id,
      name: cat.name,
      icon: cat.icon,
      color: cat.color,
      is_default: true,
    }));
    const { data: seeded, error: seedErr } = await supabase
      .from('categories')
      .upsert(defaults, { onConflict: 'user_id,name', ignoreDuplicates: true })
      .select();

    if (seedErr) throw seedErr;
    data = seeded || [];
  }

  // Count expenses per category so the UI can show safe-delete hints
  const { data: expenseRows, error: expErr } = await supabase
    .from('expenses')
    .select('category_id')
    .eq('user_id', user.id);

  if (expErr) throw expErr;

  const counts = {};
  for (const row of expenseRows || []) {
    if (row.category_id) {
      counts[row.category_id] = (counts[row.category_id] || 0) + 1;
    }
  }

  const enriched = data.map((cat) => ({
    ...cat,
    expense_count: counts[cat.id] || 0,
  }));

  res.status(200).json({ success: true, data: enriched });
}

/**
 * POST /api/categories
 * Creates a new custom category for the logged-in user.
 */
export async function createCategory(req, res) {
  const { supabase, user } = req;
  const { name, icon = 'Tag', color = '#6D28D9' } = req.body || {};

  const nameCheck = sanitizeText(name, {
    maxLength: 40,
    required: true,
    fieldName: 'Category name',
  });
  if (nameCheck.error) throw createHttpError(400, nameCheck.error);

  const iconCheck = sanitizeText(icon, {
    maxLength: 40,
    required: false,
    fieldName: 'Icon',
  });
  if (iconCheck.error) throw createHttpError(400, iconCheck.error);

  if (!isValidHexColor(color)) {
    throw createHttpError(400, 'Color must be a valid hex code (e.g. #6D28D9).');
  }

  const { data, error } = await supabase
    .from('categories')
    .insert({
      user_id: user.id,
      name: nameCheck.value,
      icon: iconCheck.value || 'Tag',
      color,
      is_default: false,
    })
    .select()
    .single();

  if (error) throw error;

  res.status(201).json({ success: true, data: { ...data, expense_count: 0 } });
}

/**
 * PUT /api/categories/:id
 * Renames or updates icon/color of a category owned by the logged-in user.
 * Also refreshes category_name_snapshot on existing expenses using this category.
 */
export async function updateCategory(req, res) {
  const { supabase, user } = req;
  const { id } = req.params;

  if (!isValidUuid(id)) throw createHttpError(400, 'Invalid category ID.');

  const { name, icon, color } = req.body || {};
  const updates = {};

  if (name !== undefined) {
    const nameCheck = sanitizeText(name, {
      maxLength: 40,
      required: true,
      fieldName: 'Category name',
    });
    if (nameCheck.error) throw createHttpError(400, nameCheck.error);
    updates.name = nameCheck.value;
  }

  if (icon !== undefined) {
    const iconCheck = sanitizeText(icon, {
      maxLength: 40,
      required: true,
      fieldName: 'Icon',
    });
    if (iconCheck.error) throw createHttpError(400, iconCheck.error);
    updates.icon = iconCheck.value;
  }

  if (color !== undefined) {
    if (!isValidHexColor(color)) {
      throw createHttpError(400, 'Color must be a valid hex code (e.g. #6D28D9).');
    }
    updates.color = color;
  }

  if (Object.keys(updates).length === 0) {
    throw createHttpError(400, 'No valid fields provided to update.');
  }

  const { data, error } = await supabase
    .from('categories')
    .update(updates)
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .maybeSingle();

  if (error) throw error;
  if (!data) throw createHttpError(404, 'Category not found.');

  // Keep expense snapshot names synced on rename
  if (updates.name) {
    await supabase
      .from('expenses')
      .update({ category_name_snapshot: updates.name })
      .eq('category_id', id)
      .eq('user_id', user.id);
  }

  res.status(200).json({ success: true, data });
}

/**
 * DELETE /api/categories/:id
 * Deletes a custom category while safely preserving historical expenses.
 * Existing expenses keep their category_name_snapshot and get category_id = NULL.
 */
export async function deleteCategory(req, res) {
  const { supabase, user } = req;
  const { id } = req.params;

  if (!isValidUuid(id)) throw createHttpError(400, 'Invalid category ID.');

  const { data: existing, error: fetchError } = await supabase
    .from('categories')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (fetchError) throw fetchError;
  if (!existing) throw createHttpError(404, 'Category not found.');

  if (existing.is_default) {
    throw createHttpError(
      400,
      'Default categories cannot be deleted. You can rename or recolor them instead.'
    );
  }

  // Ensure historical expenses preserve the deleted category's name
  await supabase
    .from('expenses')
    .update({ category_name_snapshot: existing.name })
    .eq('category_id', id)
    .eq('user_id', user.id);

  const { error: deleteError } = await supabase
    .from('categories')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (deleteError) throw deleteError;

  res.status(200).json({
    success: true,
    message: `Category "${existing.name}" deleted. Existing expenses were preserved.`,
  });
}
