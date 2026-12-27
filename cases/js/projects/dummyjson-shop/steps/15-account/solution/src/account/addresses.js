import { cleanAddress } from "../checkout/address.js";

export const addressesKey = (userId) => `shop:addresses:${userId}`;

export function readAddresses(userId) {
  try {
    const list = JSON.parse(localStorage.getItem(addressesKey(userId)) ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function writeAddresses(userId, list) {
  if (list.length) localStorage.setItem(addressesKey(userId), JSON.stringify(list));
  else localStorage.removeItem(addressesKey(userId));
}

export function defaultAddress(userId) {
  const list = readAddresses(userId);
  return list.find((a) => a.isDefault) ?? list[0] ?? null;
}

/** Keeps exactly one default: the first address when none is marked. */
function withOneDefault(list, defaultId) {
  const id = list.some((a) => a.id === defaultId) ? defaultId : list[0]?.id;
  return list.map((a) => ({ ...a, isDefault: a.id === id }));
}

export function addAddress(userId, address) {
  const list = readAddresses(userId);
  const entry = { id: `addr-${Date.now().toString(36)}-${list.length}`, ...cleanAddress(address) };
  const next = withOneDefault([...list, entry], list.find((a) => a.isDefault)?.id);
  writeAddresses(userId, next);
  return next;
}

export function makeDefault(userId, id) {
  const next = withOneDefault(readAddresses(userId), id);
  writeAddresses(userId, next);
  return next;
}

export function removeAddress(userId, id) {
  const list = readAddresses(userId);
  const remaining = list.filter((a) => a.id !== id);
  const next = withOneDefault(remaining, list.find((a) => a.isDefault && a.id !== id)?.id);
  writeAddresses(userId, next);
  return next;
}
