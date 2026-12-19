export function makeId(prefix: string): string {
  return `${prefix}_${randomToken()}`;
}

export function randomId(): string {
  return Math.random().toString(36).slice(2);
}
