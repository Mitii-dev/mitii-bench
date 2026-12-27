export const ADDRESS_FIELDS = [
  { key: "name", label: "Full name", autoComplete: "name" },
  { key: "line1", label: "Street address", autoComplete: "address-line1" },
  { key: "city", label: "City", autoComplete: "address-level2" },
  { key: "state", label: "State", autoComplete: "address-level1" },
  { key: "zip", label: "ZIP code", autoComplete: "postal-code" },
  { key: "phone", label: "Phone", autoComplete: "tel" },
];

export const EMPTY_ADDRESS = Object.fromEntries(ADDRESS_FIELDS.map((f) => [f.key, ""]));

/** `{ field: message }` for every invalid field; empty when the address is valid. */
export function validateAddress(address) {
  const errors = {};
  for (const { key, label } of ADDRESS_FIELDS) {
    if (!String(address[key] ?? "").trim()) errors[key] = `${label} is required.`;
  }
  if (!errors.zip && !/^\d{5}$/.test(address.zip.trim())) errors.zip = "Enter a 5-digit ZIP code.";
  if (!errors.phone && address.phone.replace(/\D/g, "").length !== 10) errors.phone = "Enter a 10-digit phone number.";
  return errors;
}

export const cleanAddress = (address) =>
  Object.fromEntries(ADDRESS_FIELDS.map(({ key }) => [key, String(address[key] ?? "").trim()]));
