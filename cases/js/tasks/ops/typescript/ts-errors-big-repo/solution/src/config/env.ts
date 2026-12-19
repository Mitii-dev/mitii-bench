export function portLabel(env: { PORT?: string }): string {
  return (env.PORT ?? "").trim();
}
