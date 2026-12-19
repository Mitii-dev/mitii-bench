export function readField(record: object, key: string): unknown {
  return (record as Record<string, unknown>)[key];
}
