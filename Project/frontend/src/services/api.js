import { supabase } from './supabaseClient.js';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

/**
 * Attaches the current Supabase session access token to every Express API call.
 * Express verifies this token and enforces PostgreSQL Row Level Security.
 */
async function request(endpoint, options = {}) {
  let token = null;

  if (supabase) {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    token = session?.access_token || null;
  }

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message = payload?.error || `Request failed with status ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return payload;
}

function buildQuery(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'all') {
      sp.append(key, String(value));
    }
  });
  const str = sp.toString();
  return str ? `?${str}` : '';
}

export const api = {
  // Auth & Profile
  getMe: () => request('/auth/me'),
  updateProfile: (body) =>
    request('/auth/profile', { method: 'PUT', body: JSON.stringify(body) }),

  // Dashboard & analytics summary
  getDashboardSummary: (params) => request(`/dashboard/summary${buildQuery(params)}`),

  // Expenses
  getExpenses: (params) => request(`/expenses${buildQuery(params)}`),
  createExpense: (body) =>
    request('/expenses', { method: 'POST', body: JSON.stringify(body) }),
  updateExpense: (id, body) =>
    request(`/expenses/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteExpense: (id) => request(`/expenses/${id}`, { method: 'DELETE' }),

  // Categories
  getCategories: () => request('/categories'),
  createCategory: (body) =>
    request('/categories', { method: 'POST', body: JSON.stringify(body) }),
  updateCategory: (id, body) =>
    request(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteCategory: (id) => request(`/categories/${id}`, { method: 'DELETE' }),

  // Budgets
  getBudgets: (params) => request(`/budgets${buildQuery(params)}`),
  saveBudget: (body) =>
    request('/budgets', { method: 'POST', body: JSON.stringify(body) }),
  updateBudget: (id, body) =>
    request(`/budgets/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  // Savings Goals & Contributions
  getGoals: () => request('/goals'),
  createGoal: (body) =>
    request('/goals', { method: 'POST', body: JSON.stringify(body) }),
  updateGoal: (id, body) =>
    request(`/goals/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteGoal: (id) => request(`/goals/${id}`, { method: 'DELETE' }),
  getContributions: (goalId) => request(`/goals/${goalId}/contributions`),
  addContribution: (goalId, body) =>
    request(`/goals/${goalId}/contributions`, { method: 'POST', body: JSON.stringify(body) }),
};
