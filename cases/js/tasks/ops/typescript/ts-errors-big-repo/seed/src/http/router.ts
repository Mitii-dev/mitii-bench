export function dispatch(handler: string, path: string): string {
  return handler(path);
}
