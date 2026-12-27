export const AUTH_KEY = "shop:auth";

export function readAuth() {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed?.accessToken ? parsed : null;
  } catch {
    return null;
  }
}

export function writeAuth({ accessToken, refreshToken }) {
  localStorage.setItem(AUTH_KEY, JSON.stringify({ accessToken, refreshToken }));
}

export function clearAuth() {
  localStorage.removeItem(AUTH_KEY);
}
