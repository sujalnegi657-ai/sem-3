import {
  enrichSavingsGoal,
  formatDateISO,
  getBudgetWarningLevel,
  getCurrentWeekRange,
  getMonthDateRange,
  roundCurrency,
} from '../utils/calculations.js';

const MONTH_SHORT_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const WEEKDAY_SHORT_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/**
 * GET /api/dashboard/summary
 * Aggregates real database data for the dashboard and analytics charts.
 * Supports optional ?month=1-12&year=YYYY query parameters.
 */
export async function getDashboardSummary(req, res) {
  const { supabase, user } = req;
  const now = new Date();

  const selectedMonth = Number(req.query.month) || now.getMonth() + 1;
  const selectedYear = Number(req.query.year) || now.getFullYear();

  const safeMonth = Math.min(12, Math.max(1, selectedMonth));
  const safeYear = Math.min(2100, Math.max(2000, selectedYear));

  const todayStr = formatDateISO(now);
  const { start: monthStart, end: monthEnd, lastDay } = getMonthDateRange(safeMonth, safeYear);
  const weekRange = getCurrentWeekRange(now);

  // Previous month bounds for comparison chart
  const prevMonthDate = new Date(safeYear, safeMonth - 2, 1);
  const prevMonth = prevMonthDate.getMonth() + 1;
  const prevYear = prevMonthDate.getFullYear();
  const prevRange = getMonthDateRange(prevMonth, prevYear);

  // Fetch 6 months window for monthly bar chart (ending at selected month)
  const sixMonthsAgoDate = new Date(safeYear, safeMonth - 6, 1);
  const trendStart = formatDateISO(sixMonthsAgoDate);
  const queryEnd = monthEnd > weekRange.end ? monthEnd : weekRange.end;

  // Run independent DB queries in parallel
  const [expensesRes, budgetRes, goalsRes, recentRes] = await Promise.all([
    supabase
      .from('expenses')
      .select('id, title, amount, expense_date, category_id, category_name_snapshot, payment_method, categories(name, icon, color)')
      .eq('user_id', user.id)
      .gte('expense_date', trendStart < prevRange.start ? trendStart : prevRange.start)
      .lte('expense_date', queryEnd)
      .order('expense_date', { ascending: false }),
    supabase
      .from('budgets')
      .select('*')
      .eq('user_id', user.id)
      .eq('month', safeMonth)
      .eq('year', safeYear)
      .maybeSingle(),
    supabase
      .from('savings_goals')
      .select('*')
      .eq('user_id', user.id)
      .order('is_completed', { ascending: true })
      .order('target_date', { ascending: true }),
    supabase
      .from('expenses')
      .select('id, title, amount, expense_date, category_id, category_name_snapshot, payment_method, description, categories(name, icon, color)')
      .eq('user_id', user.id)
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(6),
  ]);

  if (expensesRes.error) throw expensesRes.error;
  if (budgetRes.error) throw budgetRes.error;
  if (goalsRes.error) throw goalsRes.error;
  if (recentRes.error) throw recentRes.error;

  const allExpenses = expensesRes.data || [];

  // Core KPIs
  let totalThisMonth = 0;
  let totalPrevMonth = 0;
  let totalThisWeek = 0;
  let totalToday = 0;

  const categoryTotalsMap = new Map();
  const prevCategoryTotalsMap = new Map();
  const monthlyTotalsMap = new Map();
  const weeklyTotalsMap = new Map();

  // Initialize last 6 months buckets
  for (let i = 5; i >= 0; i--) {
    const d = new Date(safeYear, safeMonth - 1 - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    monthlyTotalsMap.set(key, {
      key,
      label: `${MONTH_SHORT_NAMES[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`,
      total: 0,
    });
  }

  // Initialize current week (Mon..Sun) buckets
  const weekStartDate = new Date(`${weekRange.start}T00:00:00`);
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStartDate);
    d.setDate(weekStartDate.getDate() + i);
    const key = formatDateISO(d);
    weeklyTotalsMap.set(key, {
      date: key,
      day: WEEKDAY_SHORT_NAMES[i],
      total: 0,
    });
  }

  for (const exp of allExpenses) {
    const amt = Number(exp.amount) || 0;
    const dateStr = exp.expense_date;
    const catName = exp.categories?.name || exp.category_name_snapshot || 'Others';
    const catColor = exp.categories?.color || '#64748B';
    const catIcon = exp.categories?.icon || 'MoreHorizontal';

    // Selected month aggregation
    if (dateStr >= monthStart && dateStr <= monthEnd) {
      totalThisMonth += amt;
      const existing = categoryTotalsMap.get(catName) || {
        name: catName,
        color: catColor,
        icon: catIcon,
        value: 0,
        count: 0,
      };
      existing.value = roundCurrency(existing.value + amt);
      existing.count += 1;
      categoryTotalsMap.set(catName, existing);
    }

    // Previous month aggregation
    if (dateStr >= prevRange.start && dateStr <= prevRange.end) {
      totalPrevMonth += amt;
      prevCategoryTotalsMap.set(catName, roundCurrency((prevCategoryTotalsMap.get(catName) || 0) + amt));
    }

    // This week (Mon-Sun)
    if (dateStr >= weekRange.start && dateStr <= weekRange.end) {
      totalThisWeek += amt;
      const dayBucket = weeklyTotalsMap.get(dateStr);
      if (dayBucket) {
        dayBucket.total = roundCurrency(dayBucket.total + amt);
      }
    }

    // Today
    if (dateStr === todayStr) {
      totalToday += amt;
    }

    // 6-month trend bucket
    const ymKey = dateStr.slice(0, 7);
    const monthBucket = monthlyTotalsMap.get(ymKey);
    if (monthBucket) {
      monthBucket.total = roundCurrency(monthBucket.total + amt);
    }
  }

  totalThisMonth = roundCurrency(totalThisMonth);
  totalPrevMonth = roundCurrency(totalPrevMonth);
  totalThisWeek = roundCurrency(totalThisWeek);
  totalToday = roundCurrency(totalToday);

  // Average daily spending for the selected month
  const isCurrentPeriod = safeMonth === now.getMonth() + 1 && safeYear === now.getFullYear();
  const elapsedDays = isCurrentPeriod ? Math.max(1, now.getDate()) : lastDay;
  const averageDailySpending = roundCurrency(totalThisMonth / elapsedDays);

  // Category-wise breakdown sorted descending
  const categoryBreakdown = Array.from(categoryTotalsMap.values())
    .sort((a, b) => b.value - a.value)
    .map((item) => ({
      ...item,
      percentage: totalThisMonth > 0 ? roundCurrency((item.value / totalThisMonth) * 100) : 0,
    }));

  // Monthly comparison by category (current vs previous)
  const allCatNames = new Set([...categoryTotalsMap.keys(), ...prevCategoryTotalsMap.keys()]);
  const categoryComparison = Array.from(allCatNames)
    .map((name) => ({
      category: name,
      current: categoryTotalsMap.get(name)?.value || 0,
      previous: prevCategoryTotalsMap.get(name) || 0,
    }))
    .sort((a, b) => Math.max(b.current, b.previous) - Math.max(a.current, a.previous))
    .slice(0, 8);

  // Budget summary
  const budgetRow = budgetRes.data;
  const budget = budgetRow
    ? {
        id: budgetRow.id,
        month: budgetRow.month,
        year: budgetRow.year,
        amount: Number(budgetRow.amount),
        spent_amount: totalThisMonth,
        remaining_amount: roundCurrency(Number(budgetRow.amount) - totalThisMonth),
        usage_percentage:
          Number(budgetRow.amount) > 0
            ? roundCurrency((totalThisMonth / Number(budgetRow.amount)) * 100)
            : 0,
        warning_level: getBudgetWarningLevel(
          Number(budgetRow.amount) > 0 ? (totalThisMonth / Number(budgetRow.amount)) * 100 : 0
        ),
      }
    : null;

  // Savings goals summary
  const goals = (goalsRes.data || []).map((g) => enrichSavingsGoal(g, todayStr));
  const totalSavings = roundCurrency(goals.reduce((s, g) => s + g.saved_amount, 0));
  const totalSavingsTarget = roundCurrency(goals.reduce((s, g) => s + g.target_amount, 0));
  const activeGoals = goals.filter((g) => !g.is_completed);

  const recentTransactions = (recentRes.data || []).map((row) => ({
    id: row.id,
    title: row.title,
    amount: Number(row.amount),
    expense_date: row.expense_date,
    payment_method: row.payment_method,
    description: row.description,
    category_id: row.category_id,
    category_name: row.categories?.name || row.category_name_snapshot || 'Others',
    category_icon: row.categories?.icon || 'MoreHorizontal',
    category_color: row.categories?.color || '#64748B',
  }));

  res.status(200).json({
    success: true,
    data: {
      period: {
        month: safeMonth,
        year: safeYear,
        label: `${MONTH_SHORT_NAMES[safeMonth - 1]} ${safeYear}`,
        previous_label: `${MONTH_SHORT_NAMES[prevMonth - 1]} ${prevYear}`,
      },
      summary: {
        total_this_month: totalThisMonth,
        total_prev_month: totalPrevMonth,
        month_change_percentage:
          totalPrevMonth > 0
            ? roundCurrency(((totalThisMonth - totalPrevMonth) / totalPrevMonth) * 100)
            : null,
        total_this_week: totalThisWeek,
        total_today: totalToday,
        average_daily_spending: averageDailySpending,
        total_savings: totalSavings,
        total_savings_target: totalSavingsTarget,
        active_goals_count: activeGoals.length,
        completed_goals_count: goals.length - activeGoals.length,
      },
      budget,
      recent_transactions: recentTransactions,
      category_breakdown: categoryBreakdown,
      monthly_trend: Array.from(monthlyTotalsMap.values()),
      weekly_trend: Array.from(weeklyTotalsMap.values()),
      monthly_comparison: {
        totals: [
          {
            period: `${MONTH_SHORT_NAMES[prevMonth - 1]} ${prevYear}`,
            amount: totalPrevMonth,
          },
          {
            period: `${MONTH_SHORT_NAMES[safeMonth - 1]} ${safeYear}`,
            amount: totalThisMonth,
          },
        ],
        by_category: categoryComparison,
      },
      savings_goals: goals,
    },
  });
}
