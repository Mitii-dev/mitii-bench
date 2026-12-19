export function makeId(prefix: string): string {
  return `${prefix}_${randomId()}`;
}

export function randomId(): string {
  return Math.random().toString(36).slice(2);
}
