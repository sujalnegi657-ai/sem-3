import { DEFAULT_CATEGORIES, createHttpError, sanitizeText } from '../utils/validators.js';

/**
 * Parses an optional age value into a valid integer between 10 and 120.
 */
function parseOptionalAge(value) {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  if (!Number.isInteger(num) || num < 10 || num > 120) {
    return null;
  }
  return num;
}

/**
 * Ensures the authenticated user has a single profile row and 10 default categories.
 * Uses `upsert` on `id` so duplicate profiles are never created.
 */
async function ensureUserSetup(supabase, user) {
  const metaName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    null;
  const metaPhone = user.phone || user.user_metadata?.phone || null;
  const metaAge = parseOptionalAge(user.user_metadata?.age);

  const fallbackName =
    metaName ||
    (metaPhone ? `User ${metaPhone.slice(-4)}` : null) ||
    (user.email ? user.email.split('@')[0] : 'Friend');

  const { data: existingProfile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  let profile = existingProfile;

  if (!profile) {
    const { data: upserted, error: upsertError } = await supabase
      .from('profiles')
      .upsert(
        {
          id: user.id,
          full_name: fallbackName,
          phone: metaPhone,
          age: metaAge,
          email: user.email || null,
          currency: 'INR',
        },
        { onConflict: 'id' }
      )
      .select()
      .single();

    if (!upsertError) {
      profile = upserted;
    }
  } else {
    // Fill missing phone/age/name if metadata has newer values
    const updates = {};
    if (!profile.phone && metaPhone) updates.phone = metaPhone;
    if (!profile.age && metaAge) updates.age = metaAge;
    if (!profile.full_name && fallbackName) updates.full_name = fallbackName;

    if (Object.keys(updates).length > 0) {
      const { data: updated } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', user.id)
        .select()
        .single();
      if (updated) profile = updated;
    }
  }

  // Ensure default categories exist for brand-new accounts
  const { count } = await supabase
    .from('categories')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id);

  if (count === 0) {
    const rows = DEFAULT_CATEGORIES.map((cat) => ({
      user_id: user.id,
      name: cat.name,
      icon: cat.icon,
      color: cat.color,
      is_default: true,
    }));
    await supabase.from('categories').upsert(rows, {
      onConflict: 'user_id,name',
      ignoreDuplicates: true,
    });
  }

  return (
    profile || {
      id: user.id,
      full_name: fallbackName,
      phone: metaPhone,
      age: metaAge,
      email: user.email || null,
      currency: 'INR',
    }
  );
}

/**
 * GET /api/auth/me
 * Returns the verified logged-in user's profile info.
 */
export async function getMe(req, res) {
  const profile = await ensureUserSetup(req.supabase, req.user);

  res.status(200).json({
    success: true,
    data: {
      id: req.user.id,
      phone: profile.phone || req.user.phone || null,
      age: profile.age ?? null,
      email: profile.email || req.user.email || null,
      full_name: profile.full_name,
      currency: profile.currency || 'INR',
      created_at: profile.created_at || req.user.created_at,
    },
  });
}

/**
 * PUT /api/auth/profile
 * Creates or updates the authenticated user's profile (full_name, phone, age).
 */
export async function updateProfile(req, res) {
  const { supabase, user } = req;
  const { full_name, phone, age } = req.body || {};

  // Ensure row & default categories exist first
  const existing = await ensureUserSetup(supabase, user);

  const updates = {
    id: user.id,
    full_name: existing.full_name,
    phone: existing.phone || user.phone || null,
    age: existing.age ?? null,
    currency: existing.currency || 'INR',
  };

  if (full_name !== undefined) {
    const nameCheck = sanitizeText(full_name, {
      maxLength: 80,
      required: true,
      fieldName: 'Full name',
    });
    if (nameCheck.error) throw createHttpError(400, nameCheck.error);
    updates.full_name = nameCheck.value;
  }

  if (phone !== undefined && phone !== null && String(phone).trim() !== '') {
    const cleanedPhone = String(phone).trim();
    if (!/^\+[1-9]\d{7,14}$/.test(cleanedPhone)) {
      throw createHttpError(400, 'Phone number must be in valid E.164 format (e.g. +919876543210).');
    }
    updates.phone = cleanedPhone;
  }

  if (age !== undefined && age !== null && age !== '') {
    const numericAge = Number(age);
    if (!Number.isInteger(numericAge) || numericAge < 10 || numericAge > 120) {
      throw createHttpError(400, 'Age must be a whole number between 10 and 120.');
    }
    updates.age = numericAge;
  }

  const { data, error } = await supabase
    .from('profiles')
    .upsert(updates, { onConflict: 'id' })
    .select()
    .single();

  if (error) throw error;

  res.status(200).json({
    success: true,
    data: {
      id: user.id,
      phone: data.phone,
      age: data.age,
      email: data.email || null,
      full_name: data.full_name,
      currency: data.currency || 'INR',
      created_at: data.created_at,
    },
  });
}
