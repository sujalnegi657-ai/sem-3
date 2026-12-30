import {
  ALLOWED_PAYMENT_METHODS,
  createHttpError,
  getTodayDateString,
  isValidDateString,
  isValidUuid,
  parsePositiveAmount,
  sanitizeText,
} from '../utils/validators.js';

/**
 * Formats an expense row with safe category display details even if its
 * original category was later deleted.
 */
function formatExpenseRow(row) {
  const category = row.categories || null;
  return {
    id: row.id,
    title: row.title,
    amount: Number(row.amount),
    category_id: row.category_id,
    category_name: category?.name || row.category_name_snapshot || 'Others',
    category_icon: category?.icon || 'MoreHorizontal',
    category_color: category?.color || '#64748B',
    category_deleted: Boolean(!category && row.category_id === null),
    expense_date: row.expense_date,
    payment_method: row.payment_method,
    description: row.description,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

/**
 * Resolves a category_id and verifies it belongs to the logged-in user.
 */
async function resolveCategoryForUser(supabase, userId, categoryId) {
  if (!categoryId) {
    return { categoryId: null, categoryName: 'Others' };
  }
  if (!isValidUuid(categoryId)) {
    throw createHttpError(400, 'Invalid category ID.');
  }

  const { data: cat, error } = await supabase
    .from('categories')
    .select('id, name')
    .eq('id', categoryId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  if (!cat) {
    throw createHttpError(400, 'Selected category does not exist.');
  }

  return { categoryId: cat.id, categoryName: cat.name };
}

/**
 * GET /api/expenses
 * Supports filters: search, category_id, start_date, end_date, payment_method,
 * sort_by (date|amount|title), sort_order (asc|desc).
 */
export async function listExpenses(req, res) {
  const { supabase, user } = req;
  const {
    search,
    category_id,
    start_date,
    end_date,
    payment_method,
    sort_by = 'date',
    sort_order = 'desc',
    limit,
  } = req.query;

  let query = supabase
    .from('expenses')
    .select('*, categories(id, name, icon, color)')
    .eq('user_id', user.id);

  if (category_id && category_id !== 'all') {
    if (category_id === 'uncategorized') {
      query = query.is('category_id', null);
    } else if (isValidUuid(category_id)) {
      query = query.eq('category_id', category_id);
    } else {
      throw createHttpError(400, 'Invalid category filter.');
    }
  }

  if (start_date) {
    if (!isValidDateString(start_date)) {
      throw createHttpError(400, 'Invalid start_date format. Use YYYY-MM-DD.');
    }
    query = query.gte('expense_date', start_date);
  }

  if (end_date) {
    if (!isValidDateString(end_date)) {
      throw createHttpError(400, 'Invalid end_date format. Use YYYY-MM-DD.');
    }
    query = query.lte('expense_date', end_date);
  }

  if (payment_method && payment_method !== 'all') {
    if (!ALLOWED_PAYMENT_METHODS.includes(payment_method)) {
      throw createHttpError(400, 'Invalid payment method filter.');
    }
    query = query.eq('payment_method', payment_method);
  }

  if (search && String(search).trim().length > 0) {
    const safeTerm = String(search).trim().replace(/[%,()]/g, '');
    if (safeTerm.length > 0) {
      query = query.or(
        `title.ilike.%${safeTerm}%,description.ilike.%${safeTerm}%,category_name_snapshot.ilike.%${safeTerm}%`
      );
    }
  }

  const sortColumnMap = {
    date: 'expense_date',
    amount: 'amount',
    title: 'title',
    created: 'created_at',
  };
  const orderCol = sortColumnMap[sort_by] || 'expense_date';
  const ascending = sort_order === 'asc';

  query = query.order(orderCol, { ascending });
  if (orderCol !== 'created_at') {
    query = query.order('created_at', { ascending: false });
  }

  if (limit) {
    const parsedLimit = Math.min(500, Math.max(1, Number(limit) || 50));
    query = query.limit(parsedLimit);
  }

  const { data, error } = await query;
  if (error) throw error;

  const expenses = (data || []).map(formatExpenseRow);
  const totalAmount = expenses.reduce((sum, item) => sum + item.amount, 0);

  res.status(200).json({
    success: true,
    data: expenses,
    meta: {
      count: expenses.length,
      total_amount: Math.round(totalAmount * 100) / 100,
    },
  });
}

/**
 * POST /api/expenses
 * Creates a new expense for the authenticated user.
 */
export async function createExpense(req, res) {
  const { supabase, user } = req;
  const {
    title,
    amount,
    category_id,
    expense_date,
    payment_method = 'UPI',
    description,
  } = req.body || {};

  const titleCheck = sanitizeText(title, {
    maxLength: 120,
    required: true,
    fieldName: 'Title',
  });
  if (titleCheck.error) throw createHttpError(400, titleCheck.error);

  const amountCheck = parsePositiveAmount(amount, 'Amount');
  if (amountCheck.error) throw createHttpError(400, amountCheck.error);

  const dateStr = expense_date || getTodayDateString();
  if (!isValidDateString(dateStr)) {
    throw createHttpError(400, 'Expense date must be a valid YYYY-MM-DD date.');
  }

  if (!ALLOWED_PAYMENT_METHODS.includes(payment_method)) {
    throw createHttpError(400, 'Invalid payment method.');
  }

  const descCheck = sanitizeText(description, {
    maxLength: 500,
    required: false,
    fieldName: 'Description',
  });
  if (descCheck.error) throw createHttpError(400, descCheck.error);

  const { categoryId, categoryName } = await resolveCategoryForUser(
    supabase,
    user.id,
    category_id
  );

  const { data, error } = await supabase
    .from('expenses')
    .insert({
      user_id: user.id,
      category_id: categoryId,
      category_name_snapshot: categoryName,
      title: titleCheck.value,
      amount: amountCheck.value,
      expense_date: dateStr,
      payment_method,
      description: descCheck.value,
    })
    .select('*, categories(id, name, icon, color)')
    .single();

  if (error) throw error;

  res.status(201).json({
    success: true,
    data: formatExpenseRow(data),
  });
}

/**
 * PUT /api/expenses/:id
 * Updates an expense owned by the authenticated user.
 */
export async function updateExpense(req, res) {
  const { supabase, user } = req;
  const { id } = req.params;

  if (!isValidUuid(id)) throw createHttpError(400, 'Invalid expense ID.');

  const {
    title,
    amount,
    category_id,
    expense_date,
    payment_method,
    description,
  } = req.body || {};

  const updates = {};

  if (title !== undefined) {
    const titleCheck = sanitizeText(title, {
      maxLength: 120,
      required: true,
      fieldName: 'Title',
    });
    if (titleCheck.error) throw createHttpError(400, titleCheck.error);
    updates.title = titleCheck.value;
  }

  if (amount !== undefined) {
    const amountCheck = parsePositiveAmount(amount, 'Amount');
    if (amountCheck.error) throw createHttpError(400, amountCheck.error);
    updates.amount = amountCheck.value;
  }

  if (category_id !== undefined) {
    const { categoryId, categoryName } = await resolveCategoryForUser(
      supabase,
      user.id,
      category_id
    );
    updates.category_id = categoryId;
    updates.category_name_snapshot = categoryName;
  }

  if (expense_date !== undefined) {
    if (!isValidDateString(expense_date)) {
      throw createHttpError(400, 'Expense date must be a valid YYYY-MM-DD date.');
    }
    updates.expense_date = expense_date;
  }

  if (payment_method !== undefined) {
    if (!ALLOWED_PAYMENT_METHODS.includes(payment_method)) {
      throw createHttpError(400, 'Invalid payment method.');
    }
    updates.payment_method = payment_method;
  }

  if (description !== undefined) {
    const descCheck = sanitizeText(description, {
      maxLength: 500,
      required: false,
      fieldName: 'Description',
    });
    if (descCheck.error) throw createHttpError(400, descCheck.error);
    updates.description = descCheck.value;
  }

  if (Object.keys(updates).length === 0) {
    throw createHttpError(400, 'No valid fields provided to update.');
  }

  const { data, error } = await supabase
    .from('expenses')
    .update(updates)
    .eq('id', id)
    .eq('user_id', user.id)
    .select('*, categories(id, name, icon, color)')
    .maybeSingle();

  if (error) throw error;
  if (!data) throw createHttpError(404, 'Expense not found.');

  res.status(200).json({
    success: true,
    data: formatExpenseRow(data),
  });
}

/**
 * DELETE /api/expenses/:id
 * Deletes an expense owned by the authenticated user.
 */
export async function deleteExpense(req, res) {
  const { supabase, user } = req;
  const { id } = req.params;

  if (!isValidUuid(id)) throw createHttpError(400, 'Invalid expense ID.');

  const { data, error } = await supabase
    .from('expenses')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)
    .select('id, title')
    .maybeSingle();

  if (error) throw error;
  if (!data) throw createHttpError(404, 'Expense not found.');

  res.status(200).json({
    success: true,
    message: `Expense "${data.title}" deleted successfully.`,
  });
}
