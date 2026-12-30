import { getTodayInputDate } from './formatters.js';

function toUtcMs(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function roundAmount(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

/**
 * Client-side live calculation for savings goals (mirrors backend logic so
 * modal previews update instantly while typing).
 */
export function calculateGoalMetrics({ targetAmount, savedAmount, targetDate, customDailyRate }) {
  const target = Math.max(0, Number(targetAmount) || 0);
  const saved = Math.max(0, Number(savedAmount) || 0);
  const remaining = Math.max(0, roundAmount(target - saved));
  const percentage = target > 0 ? Math.min(100, roundAmount((saved / target) * 100)) : 0;
  const isCompleted = target > 0 && remaining <= 0;

  let daysRemaining = 0;
  let isPastDue = false;
  let isValidDate = false;

  if (targetDate && /^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
    const todayStr = getTodayInputDate();
    const diffDays = Math.ceil((toUtcMs(targetDate) - toUtcMs(todayStr)) / 86400000);
    isValidDate = true;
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

  if (!isCompleted && remaining > 0 && isValidDate) {
    const effectiveDays = Math.max(1, daysRemaining);
    requiredDaily = roundAmount(remaining / effectiveDays);
    requiredWeekly = roundAmount(requiredDaily * Math.min(7, effectiveDays));
    requiredMonthly = roundAmount(requiredDaily * Math.min(30, effectiveDays));
  }

  // Estimated completion date based on custom contribution rate or required daily rate
  let estimatedCompletionDate = null;
  const rate = Number(customDailyRate) > 0 ? Number(customDailyRate) : requiredDaily;
  if (!isCompleted && remaining > 0 && rate > 0) {
    const daysNeeded = Math.ceil(remaining / rate);
    const eta = new Date();
    eta.setDate(eta.getDate() + daysNeeded);
    const y = eta.getFullYear();
    const m = String(eta.getMonth() + 1).padStart(2, '0');
    const d = String(eta.getDate()).padStart(2, '0');
    estimatedCompletionDate = `${y}-${m}-${d}`;
  }

  return {
    remaining,
    percentage,
    isCompleted,
    daysRemaining,
    isPastDue,
    isValidDate,
    requiredDaily,
    requiredWeekly,
    requiredMonthly,
    estimatedCompletionDate,
  };
}

/**
 * Pure local savings simulator (no database calls needed).
 * Supports 'daily', 'weekly', and 'monthly' contribution frequencies.
 */
export function simulateSavings(amount, frequency = 'daily') {
  const value = Math.max(0, Number(amount) || 0);

  let dailyEquivalent = value;
  if (frequency === 'weekly') dailyEquivalent = value / 7;
  if (frequency === 'monthly') dailyEquivalent = value / 30;

  const totalAfterDays = (days) => {
    if (frequency === 'daily') return roundAmount(value * days);
    if (frequency === 'weekly') return roundAmount((value / 7) * days);
    return roundAmount((value / 30) * days);
  };

  return {
    dailyEquivalent: roundAmount(dailyEquivalent),
    weeklyEquivalent: roundAmount(dailyEquivalent * 7),
    monthlyEquivalent: roundAmount(dailyEquivalent * 30),
    milestones: [
      { label: '7 Days', days: 7, subtitle: '1 week', total: totalAfterDays(7) },
      { label: '30 Days', days: 30, subtitle: '1 month', total: totalAfterDays(30) },
      { label: '90 Days', days: 90, subtitle: '3 months', total: totalAfterDays(90) },
      { label: '180 Days', days: 180, subtitle: '6 months', total: totalAfterDays(180) },
      { label: '365 Days', days: 365, subtitle: '1 year', total: totalAfterDays(365) },
    ],
    chartData: [
      { period: 'Week 1', amount: totalAfterDays(7) },
      { period: 'Month 1', amount: totalAfterDays(30) },
      { period: 'Month 3', amount: totalAfterDays(90) },
      { period: 'Month 6', amount: totalAfterDays(180) },
      { period: 'Month 9', amount: totalAfterDays(270) },
      { period: 'Year 1', amount: totalAfterDays(365) },
    ],
  };
}
