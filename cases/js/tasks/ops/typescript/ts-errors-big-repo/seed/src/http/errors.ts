export type ApiError = {
  code: string;
  message: string;
};

export function notFound(message: string): ApiError {
  return { code: "not_found", message, status: 404 };
}
