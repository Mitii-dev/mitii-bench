export function slugify(value: string, separator: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, separator);
}

export function titleCase(value: string): string {
  return slugify(value, "-");
}
