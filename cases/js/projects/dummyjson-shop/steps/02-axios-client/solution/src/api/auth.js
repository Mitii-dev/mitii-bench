import client from "./client.js";
import { API_BASE_URL } from "./config.js";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function readError(res) {
  try {
    const body = await res.json();
    if (body?.message) return body.message;
  } catch {
    // non-JSON error body
  }
  return `Request failed (${res.status})`;
}

/** Login stays on fetch: no token yet, and a 400 must not trigger the 401 logout. */
export async function login(username, password) {
  let res;
  try {
    res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
  } catch {
    throw new ApiError("Network error. Check your connection and try again.", 0);
  }
  if (!res.ok) throw new ApiError(await readError(res), res.status);
  return res.json();
}

export async function fetchMe() {
  try {
    const { data } = await client.get("/auth/me");
    return data;
  } catch (error) {
    throw new ApiError(error.response?.data?.message ?? error.message, error.response?.status ?? 0);
  }
}
