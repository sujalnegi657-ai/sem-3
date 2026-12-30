import {
  getBudgetWarningLevel,
  getMonthDateRange,
  roundCurrency,
} from '../utils/calculations.js';
import {
  createHttpError,
  isValidUuid,
  parsePositiveAmount,
} from '../utils/validators.js';

/**
 * Helper to compute spent amount for a specific month and year.
 */
async function getSpentForPeriod(supabase, userId, month, year) {
  const { start, end } = getMonthDateRange(month, year);
  const { data, error } = await supabase
    .from('expenses')
    .select('amount')
    .eq('user_id', userId)
    .gte('expense_date', start)
    .lte('expense_date', end);

  if (error) throw error;

  return roundCurrency((data || []).reduce((sum, row) => sum + Number(row.amount), 0));
}

function enrichBudget(budget, spent) {
  const totalBudget = Number(budget.amount);
  const remaining = roundCurrency(totalBudget - spent);
  const usagePercentage = totalBudget > 0 ? roundCurrency((spent / totalBudget) * 100) : 0;

  return {
    ...budget,
    amount: totalBudget,
    spent_amount: spent,
    remaining_amount: remaining,
    usage_percentage: usagePercentage,
    warning_level: getBudgetWarningLevel(usagePercentage),
  };
}

/**
 * GET /api/budgets
 * Lists budgets with live spending stats. Supports ?month=&year= filter.
 */
export async function listBudgets(req, res) {
  const { supabase, user } = req;
  const { month, year } = req.query;

  let query = supabase
    .from('budgets')
    .select('*')
    .eq('user_id', user.id)
    .order('year', { ascending: false })
    .order('month', { ascending: false });

  if (month !== undefined) {
    const m = Number(month);
    if (!Number.isInteger(m) || m < 1 || m > 12) {
      throw createHttpError(400, 'Month must be an integer between 1 and 12.');
    }
    query = query.eq('month', m);
  }

  if (year !== undefined) {
    const y = Number(year);
    if (!Number.isInteger(y) || y < 2000 || y > 2100) {
      throw createHttpError(400, 'Year must be an integer between 2000 and 2100.');
    }
    query = query.eq('year', y);
  }

  const { data: budgets, error } = await query;
  if (error) throw error;

  const enriched = await Promise.all(
    (budgets || []).map(async (b) => {
      const spent = await getSpentForPeriod(supabase, user.id, b.month, b.year);
      return enrichBudget(b, spent);
    })
  );

  res.status(200).json({ success: true, data: enriched });
}

/**
 * POST /api/budgets
 * Creates or updates (upserts) the monthly budget for a given month and year.
 */
export async function createBudget(req, res) {
  const { supabase, user } = req;
  const now = new Date();
  const { month = now.getMonth() + 1, year = now.getFullYear(), amount } = req.body || {};

  const m = Number(month);
  const y = Number(year);

  if (!Number.isInteger(m) || m < 1 || m > 12) {
    throw createHttpError(400, 'Month must be between 1 and 12.');
  }
  if (!Number.isInteger(y) || y < 2000 || y > 2100) {
    throw createHttpError(400, 'Year must be between 2000 and 2100.');
  }

  const amountCheck = parsePositiveAmount(amount, 'Budget amount');
  if (amountCheck.error) throw createHttpError(400, amountCheck.error);

  const { data, error } = await supabase
    .from('budgets')
    .upsert(
      {
        user_id: user.id,
        month: m,
        year: y,
        amount: amountCheck.value,
      },
      { onConflict: 'user_id,month,year' }
    )
    .select()
    .single();

  if (error) throw error;

  const spent = await getSpentForPeriod(supabase, user.id, m, y);
  res.status(201).json({ success: true, data: enrichBudget(data, spent) });
}

/**
 * PUT /api/budgets/:id
 * Updates an existing budget amount.
 */
export async function updateBudget(req, res) {
  const { supabase, user } = req;
  const { id } = req.params;

  if (!isValidUuid(id)) throw createHttpError(400, 'Invalid budget ID.');

  const { amount } = req.body || {};
  const amountCheck = parsePositiveAmount(amount, 'Budget amount');
  if (amountCheck.error) throw createHttpError(400, amountCheck.error);

  const { data, error } = await supabase
    .from('budgets')
    .update({ amount: amountCheck.value })
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .maybeSingle();

  if (error) throw error;
  if (!data) throw createHttpError(404, 'Budget not found.');

  const spent = await getSpentForPeriod(supabase, user.id, data.month, data.year);
  res.status(200).json({ success: true, data: enrichBudget(data, spent) });
}
