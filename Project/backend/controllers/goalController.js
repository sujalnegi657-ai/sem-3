import { enrichSavingsGoal, roundCurrency } from '../utils/calculations.js';
import {
  createHttpError,
  getTodayDateString,
  isValidDateString,
  isValidUuid,
  parseNonNegativeAmount,
  parsePositiveAmount,
  sanitizeText,
} from '../utils/validators.js';

/**
 * GET /api/goals
 * Lists all savings goals for the authenticated user with calculated metrics.
 */
export async function listGoals(req, res) {
  const { supabase, user } = req;

  const { data, error } = await supabase
    .from('savings_goals')
    .select('*')
    .eq('user_id', user.id)
    .order('is_completed', { ascending: true })
    .order('target_date', { ascending: true });

  if (error) throw error;

  const today = getTodayDateString();
  const goals = (data || []).map((g) => enrichSavingsGoal(g, today));

  const totalTarget = roundCurrency(goals.reduce((s, g) => s + g.target_amount, 0));
  const totalSaved = roundCurrency(goals.reduce((s, g) => s + g.saved_amount, 0));
  const activeCount = goals.filter((g) => !g.is_completed).length;

  res.status(200).json({
    success: true,
    data: goals,
    meta: {
      total_target: totalTarget,
      total_saved: totalSaved,
      active_count: activeCount,
      completed_count: goals.length - activeCount,
    },
  });
}

/**
 * POST /api/goals
 * Creates a new savings goal.
 */
export async function createGoal(req, res) {
  const { supabase, user } = req;
  const { name, target_amount, saved_amount = 0, target_date, description } = req.body || {};

  const nameCheck = sanitizeText(name, {
    maxLength: 100,
    required: true,
    fieldName: 'Goal name',
  });
  if (nameCheck.error) throw createHttpError(400, nameCheck.error);

  const targetCheck = parsePositiveAmount(target_amount, 'Target amount');
  if (targetCheck.error) throw createHttpError(400, targetCheck.error);

  const savedCheck = parseNonNegativeAmount(saved_amount, 'Already saved amount');
  if (savedCheck.error) throw createHttpError(400, savedCheck.error);

  if (!isValidDateString(target_date)) {
    throw createHttpError(400, 'Target date must be a valid YYYY-MM-DD date.');
  }

  const descCheck = sanitizeText(description, {
    maxLength: 500,
    required: false,
    fieldName: 'Description',
  });
  if (descCheck.error) throw createHttpError(400, descCheck.error);

  const isCompleted = savedCheck.value >= targetCheck.value;

  const { data, error } = await supabase
    .from('savings_goals')
    .insert({
      user_id: user.id,
      name: nameCheck.value,
      target_amount: targetCheck.value,
      initial_amount: savedCheck.value,
      saved_amount: savedCheck.value,
      target_date,
      description: descCheck.value,
      is_completed: isCompleted,
    })
    .select()
    .single();

  if (error) throw error;

  res.status(201).json({
    success: true,
    data: enrichSavingsGoal(data),
  });
}

/**
 * PUT /api/goals/:id
 * Updates a savings goal. If saved_amount is edited directly, adjusts
 * initial_amount so saved_amount = initial_amount + SUM(contributions) stays exact.
 */
export async function updateGoal(req, res) {
  const { supabase, user } = req;
  const { id } = req.params;

  if (!isValidUuid(id)) throw createHttpError(400, 'Invalid goal ID.');

  const { data: existing, error: fetchError } = await supabase
    .from('savings_goals')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (fetchError) throw fetchError;
  if (!existing) throw createHttpError(404, 'Savings goal not found.');

  const { name, target_amount, saved_amount, target_date, description, is_completed } =
    req.body || {};

  const updates = {};

  if (name !== undefined) {
    const nameCheck = sanitizeText(name, {
      maxLength: 100,
      required: true,
      fieldName: 'Goal name',
    });
    if (nameCheck.error) throw createHttpError(400, nameCheck.error);
    updates.name = nameCheck.value;
  }

  let effectiveTarget = Number(existing.target_amount);
  if (target_amount !== undefined) {
    const targetCheck = parsePositiveAmount(target_amount, 'Target amount');
    if (targetCheck.error) throw createHttpError(400, targetCheck.error);
    updates.target_amount = targetCheck.value;
    effectiveTarget = targetCheck.value;
  }

  if (target_date !== undefined) {
    if (!isValidDateString(target_date)) {
      throw createHttpError(400, 'Target date must be a valid YYYY-MM-DD date.');
    }
    updates.target_date = target_date;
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

  let effectiveSaved = Number(existing.saved_amount);
  if (saved_amount !== undefined) {
    const savedCheck = parseNonNegativeAmount(saved_amount, 'Saved amount');
    if (savedCheck.error) throw createHttpError(400, savedCheck.error);

    // Sum existing tracked contributions so initial_amount keeps math consistent
    const { data: contribs, error: contribErr } = await supabase
      .from('savings_contributions')
      .select('amount')
      .eq('goal_id', id)
      .eq('user_id', user.id);

    if (contribErr) throw contribErr;

    const contribTotal = roundCurrency(
      (contribs || []).reduce((sum, c) => sum + Number(c.amount), 0)
    );

    if (savedCheck.value < contribTotal) {
      throw createHttpError(
        400,
        `Saved amount cannot be less than tracked contributions total (₹${contribTotal}).`
      );
    }

    updates.initial_amount = roundCurrency(savedCheck.value - contribTotal);
    updates.saved_amount = savedCheck.value;
    effectiveSaved = savedCheck.value;
  }

  if (is_completed !== undefined) {
    updates.is_completed = Boolean(is_completed);
  } else if (effectiveSaved >= effectiveTarget) {
    updates.is_completed = true;
  }

  if (Object.keys(updates).length === 0) {
    throw createHttpError(400, 'No valid fields provided to update.');
  }

  const { data, error } = await supabase
    .from('savings_goals')
    .update(updates)
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single();

  if (error) throw error;

  res.status(200).json({
    success: true,
    data: enrichSavingsGoal(data),
  });
}

/**
 * DELETE /api/goals/:id
 * Deletes a savings goal and its associated contribution history (cascade).
 */
export async function deleteGoal(req, res) {
  const { supabase, user } = req;
  const { id } = req.params;

  if (!isValidUuid(id)) throw createHttpError(400, 'Invalid goal ID.');

  const { data, error } = await supabase
    .from('savings_goals')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)
    .select('id, name')
    .maybeSingle();

  if (error) throw error;
  if (!data) throw createHttpError(404, 'Savings goal not found.');

  res.status(200).json({
    success: true,
    message: `Savings goal "${data.name}" deleted successfully.`,
  });
}

/**
 * GET /api/goals/:id/contributions
 * Lists all contribution history entries for a specific goal owned by the user.
 */
export async function listContributions(req, res) {
  const { supabase, user } = req;
  const { id } = req.params;

  if (!isValidUuid(id)) throw createHttpError(400, 'Invalid goal ID.');

  const { data: goal, error: goalErr } = await supabase
    .from('savings_goals')
    .select('id, name, initial_amount, saved_amount, target_amount')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (goalErr) throw goalErr;
  if (!goal) throw createHttpError(404, 'Savings goal not found.');

  const { data, error } = await supabase
    .from('savings_contributions')
    .select('*')
    .eq('goal_id', id)
    .eq('user_id', user.id)
    .order('contribution_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw error;

  res.status(200).json({
    success: true,
    data: (data || []).map((c) => ({ ...c, amount: Number(c.amount) })),
    meta: {
      goal_name: goal.name,
      initial_amount: Number(goal.initial_amount),
      saved_amount: Number(goal.saved_amount),
      target_amount: Number(goal.target_amount),
    },
  });
}

/**
 * POST /api/goals/:id/contributions
 * Adds a real savings contribution to a goal.
 * PostgreSQL trigger automatically updates savings_goals.saved_amount.
 */
export async function addContribution(req, res) {
  const { supabase, user } = req;
  const { id } = req.params;

  if (!isValidUuid(id)) throw createHttpError(400, 'Invalid goal ID.');

  const { amount, contribution_date, note } = req.body || {};

  const amountCheck = parsePositiveAmount(amount, 'Contribution amount');
  if (amountCheck.error) throw createHttpError(400, amountCheck.error);

  const dateStr = contribution_date || getTodayDateString();
  if (!isValidDateString(dateStr)) {
    throw createHttpError(400, 'Contribution date must be a valid YYYY-MM-DD date.');
  }

  const noteCheck = sanitizeText(note, {
    maxLength: 300,
    required: false,
    fieldName: 'Note',
  });
  if (noteCheck.error) throw createHttpError(400, noteCheck.error);

  // Confirm goal exists & belongs to user
  const { data: goalExists, error: goalErr } = await supabase
    .from('savings_goals')
    .select('id')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (goalErr) throw goalErr;
  if (!goalExists) throw createHttpError(404, 'Savings goal not found.');

  const { data: contribution, error: insertErr } = await supabase
    .from('savings_contributions')
    .insert({
      user_id: user.id,
      goal_id: id,
      amount: amountCheck.value,
      contribution_date: dateStr,
      note: noteCheck.value,
    })
    .select()
    .single();

  if (insertErr) throw insertErr;

  // Fetch updated goal (with recalculated saved_amount from DB trigger)
  const { data: updatedGoal, error: refetchErr } = await supabase
    .from('savings_goals')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single();

  if (refetchErr) throw refetchErr;

  res.status(201).json({
    success: true,
    data: {
      contribution: { ...contribution, amount: Number(contribution.amount) },
      goal: enrichSavingsGoal(updatedGoal),
    },
  });
}
