/** The only profile fields the shop edits and stores. */
export const EDITABLE_FIELDS = ["firstName", "lastName", "email", "phone"];

export const profileKey = (userId) => `shop:profile:${userId}`;

const pick = (source, keys) =>
  Object.fromEntries(keys.filter((key) => source?.[key] !== undefined).map((key) => [key, source[key]]));

export function readProfile(userId) {
  try {
    return pick(JSON.parse(localStorage.getItem(profileKey(userId)) ?? "{}"), EDITABLE_FIELDS);
  } catch {
    return {};
  }
}

export function writeProfile(userId, fields) {
  localStorage.setItem(profileKey(userId), JSON.stringify(pick(fields, EDITABLE_FIELDS)));
}

/**
 * The users API also returns passwords, bank and card data, SSN, IP and more. Keep only what the
 * shop shows, so none of it reaches the DOM, React state or storage.
 */
export function toSafeUser(user) {
  if (!user) return null;
  const safe = pick(user, ["id", "username", "firstName", "lastName", "email", "phone", "image", "role"]);
  if (user.address) safe.address = pick(user.address, ["address", "city", "state", "postalCode", "country"]);
  return safe;
}

/** Safe user with this browser's saved profile edits on top. */
export const withProfile = (user) => (user ? { ...toSafeUser(user), ...readProfile(user.id) } : null);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateProfile(fields) {
  const errors = {};
  if (!fields.firstName.trim()) errors.firstName = "First name is required.";
  if (!fields.lastName.trim()) errors.lastName = "Last name is required.";
  if (!EMAIL.test(fields.email.trim())) errors.email = "Enter a valid email address.";
  if (!fields.phone.trim()) errors.phone = "Phone is required.";
  return errors;
}
