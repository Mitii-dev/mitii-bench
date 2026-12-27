export function portLabel(env: { PORT?: string }): string {
  return (env.PORT ?? "3000").trim();
}
