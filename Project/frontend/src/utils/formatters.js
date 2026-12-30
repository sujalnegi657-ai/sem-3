const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

const inrCompactFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/**
 * Formats a number in Indian Rupee format (e.g. ₹1,25,000 or ₹1,250.50).
 */
export function formatINR(value, { whole = false } = {}) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '₹0';
  return whole ? inrCompactFormatter.format(Math.round(num)) : inrFormatter.format(num);
}

/**
 * Compact axis formatter for Recharts (e.g. ₹12k, ₹1.5L).
 */
export function formatINRCompact(value) {
  const num = Number(value) || 0;
  if (Math.abs(num) >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
  if (Math.abs(num) >= 1000) return `₹${(num / 1000).toFixed(num % 1000 === 0 ? 0 : 1)}k`;
  return `₹${Math.round(num)}`;
}

/**
 * Returns local today date as YYYY-MM-DD (avoids UTC timezone shifts in IST).
 */
export function getTodayInputDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Formats a YYYY-MM-DD string into readable Indian date (e.g. "25 Dec 2026").
 */
export function formatDisplayDate(dateStr) {
  if (!dateStr) return '—';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return dateStr;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Returns time-aware greeting using the user's real first name.
 */
export function getGreeting(fullName) {
  const hour = new Date().getHours();
  let timeGreeting = 'Good Evening';
  if (hour < 12) timeGreeting = 'Good Morning';
  else if (hour < 17) timeGreeting = 'Good Afternoon';

  const firstName =
    fullName && String(fullName).trim().length > 0
      ? String(fullName).trim().split(/\s+/)[0]
      : 'Friend';

  return `${timeGreeting}, ${firstName}!`;
}

/**
 * Extracts initials from a user's name for avatar fallbacks.
 */
export function getInitials(name) {
  if (!name) return 'KP';
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
