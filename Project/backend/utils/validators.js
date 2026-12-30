const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export const ALLOWED_PAYMENT_METHODS = [
  'UPI',
  'Cash',
  'Credit Card',
  'Debit Card',
  'Net Banking',
  'Wallet',
  'Other',
];

export const DEFAULT_CATEGORIES = [
  { name: 'Food', icon: 'UtensilsCrossed', color: '#EA580C' },
  { name: 'Travel', icon: 'Plane', color: '#0284C7' },
  { name: 'Shopping', icon: 'ShoppingBag', color: '#DB2777' },
  { name: 'Education', icon: 'GraduationCap', color: '#4F46E5' },
  { name: 'Health', icon: 'HeartPulse', color: '#DC2626' },
  { name: 'Entertainment', icon: 'Clapperboard', color: '#9333EA' },
  { name: 'Rent', icon: 'Home', color: '#0F766E' },
  { name: 'Personal', icon: 'User', color: '#D97706' },
  { name: 'Bills', icon: 'Receipt', color: '#2563EB' },
  { name: 'Others', icon: 'MoreHorizontal', color: '#64748B' },
];

export function isValidUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

export function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function isValidHexColor(value) {
  return typeof value === 'string' && HEX_COLOR_REGEX.test(value);
}

export function parsePositiveAmount(value, fieldName = 'Amount') {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    return { error: `${fieldName} must be a valid number greater than 0.` };
  }
  if (num > 999999999.99) {
    return { error: `${fieldName} is too large.` };
  }
  return { value: Math.round(num * 100) / 100 };
}

export function parseNonNegativeAmount(value, fieldName = 'Amount') {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    return { error: `${fieldName} must be a valid number greater than or equal to 0.` };
  }
  if (num > 999999999.99) {
    return { error: `${fieldName} is too large.` };
  }
  return { value: Math.round(num * 100) / 100 };
}

export function sanitizeText(value, { maxLength = 200, required = false, fieldName = 'Field' } = {}) {
  if (value === undefined || value === null) {
    if (required) return { error: `${fieldName} is required.` };
    return { value: null };
  }
  const trimmed = String(value).trim();
  if (required && trimmed.length === 0) {
    return { error: `${fieldName} cannot be empty.` };
  }
  if (trimmed.length > maxLength) {
    return { error: `${fieldName} must be ${maxLength} characters or fewer.` };
  }
  return { value: trimmed.length === 0 ? null : trimmed };
}

export function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}
