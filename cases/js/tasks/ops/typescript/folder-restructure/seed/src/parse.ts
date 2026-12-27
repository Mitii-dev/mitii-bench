export type ParseResult = {
  ok: boolean;
  value: string;
};

export function parseToken(input: string): ParseResult {
  return { ok: true, value: input };
}
