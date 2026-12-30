/**
 * Formats a Date object as YYYY-MM-DD in local time without UTC shift bugs.
 */
export function formatDateISO(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses a YYYY-MM-DD string into a UTC-midnight timestamp for accurate day math.
 */
function parseDateToUtcMs(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

/**
 * Rounds currency to 2 decimal places.
 */
export function roundCurrency(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

/**
 * Returns the warning level for a monthly budget usage percentage.
 */
export function getBudgetWarningLevel(percentage) {
  if (percentage >= 100) return 'exceeded_100';
  if (percentage >= 90) return 'warning_90';
  if (percentage >= 75) return 'warning_75';
  return 'safe';
}

/**
 * Computes enriched savings goal metrics for API responses.
 */
export function enrichSavingsGoal(goal, todayStr = formatDateISO(new Date())) {
  const targetAmount = Number(goal.target_amount) || 0;
  const savedAmount = Number(goal.saved_amount) || 0;
  const remainingAmount = Math.max(0, roundCurrency(targetAmount - savedAmount));
  const completionPercentage =
    targetAmount > 0 ? Math.min(100, roundCurrency((savedAmount / targetAmount) * 100)) : 0;

  const isCompleted = Boolean(goal.is_completed) || remainingAmount <= 0;

  const msPerDay = 1000 * 60 * 60 * 24;
  let daysRemaining = 0;
  let isPastDue = false;

  if (goal.target_date) {
    const diffDays = Math.ceil((parseDateToUtcMs(goal.target_date) - parseDateToUtcMs(todayStr)) / msPerDay);
    if (diffDays < 0) {
      isPastDue = !isCompleted;
      daysRemaining = 0;
    } else {
      daysRemaining = diffDays;
    }
  }

  let requiredDaily = 0;
  let requiredWeekly = 0;
  let requiredMonthly = 0;

  if (!isCompleted && remainingAmount > 0) {
    const effectiveDays = Math.max(1, daysRemaining);
    requiredDaily = roundCurrency(remainingAmount / effectiveDays);
    requiredWeekly = roundCurrency(requiredDaily * Math.min(7, effectiveDays));
    requiredMonthly = roundCurrency(requiredDaily * Math.min(30, effectiveDays));
  }

  return {
    ...goal,
    target_amount: targetAmount,
    saved_amount: savedAmount,
    initial_amount: Number(goal.initial_amount) || 0,
    remaining_amount: remainingAmount,
    completion_percentage: completionPercentage,
    days_remaining: daysRemaining,
    is_past_due: isPastDue,
    is_completed: isCompleted,
    required_daily: requiredDaily,
    required_weekly: requiredWeekly,
    required_monthly: requiredMonthly,
  };
}

/**
 * Returns YYYY-MM-DD start and end bounds for a given month (1-12) and year.
 */
export function getMonthDateRange(month, year) {
  const start = `${year}-${String(month).padStart(2, '0')}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const end = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  return { start, end, lastDay };
}

/**
 * Returns YYYY-MM-DD start of the current week (Monday) and end (Sunday).
 */
export function getCurrentWeekRange(referenceDate = new Date()) {
  const date = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  const dayOfWeek = date.getDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

  const start = new Date(date);
  start.setDate(date.getDate() + diffToMonday);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);

  return {
    start: formatDateISO(start),
    end: formatDateISO(end),
  };
}
