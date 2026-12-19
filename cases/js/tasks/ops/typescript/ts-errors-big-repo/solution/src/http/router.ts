export function dispatch(handler: (path: string) => string, path: string): string {
  return handler(path);
}
