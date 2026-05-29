import { ApiError, type ApiErrorType } from "./errors";

const API_URL = import.meta.env.VITE_API_URL;

export function getAccessToken(): string | null {
  return localStorage.getItem("access_token");
}

export function getRefreshToken(): string | null {
  return localStorage.getItem("refresh_token");
}

export function setTokens(access: string, refresh: string) {
  localStorage.setItem("access_token", access);
  localStorage.setItem("refresh_token", refresh);
}

export function clearTokens() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
}

async function safeJson(res: Response): Promise<Record<string, unknown> | null> {
  try {
    const text = await res.text();
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function parseJsonBody(res: Response): Promise<Record<string, unknown>> {
  const body = await safeJson(res);
  if (!body) {
    throw new ApiError("server", "Invalid response from server", res.status, null);
  }
  return body;
}

function statusToErrorType(status: number): ApiErrorType {
  if (status === 401 || status === 403) return "auth";
  if (status === 409) return "conflict";
  if (status === 400 || status === 422) return "validation";
  return "server";
}

async function throwApiError(
  res: Response,
  fallbackMessage: string
): Promise<never> {
  const body = await safeJson(res);
  const detail =
    body && typeof body.detail === "string" ? body.detail : null;
  const type = statusToErrorType(res.status);
  throw new ApiError(type, detail || fallbackMessage, res.status, detail);
}

function wrapNetworkError(err: unknown): never {
  if (err instanceof ApiError) throw err;
  throw new ApiError(
    "network",
    "Network request failed",
    null,
    null
  );
}

export async function apiFetch(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");

  const token = getAccessToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch (err) {
    throw wrapNetworkError(err);
  }

  if (response.status === 401 && getRefreshToken()) {
    let refreshRes: Response;
    try {
      refreshRes = await fetch(`${API_URL}/api/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: getRefreshToken() }),
      });
    } catch (err) {
      throw wrapNetworkError(err);
    }

    if (refreshRes.ok) {
      const data = await safeJson(refreshRes);
      if (
        data &&
        typeof data.access_token === "string" &&
        typeof data.refresh_token === "string"
      ) {
        setTokens(data.access_token, data.refresh_token);
        headers.set("Authorization", `Bearer ${data.access_token}`);
        try {
          response = await fetch(`${API_URL}${path}`, {
            ...options,
            headers,
          });
        } catch (err) {
          throw wrapNetworkError(err);
        }
      } else {
        clearTokens();
        window.location.href = "/login";
      }
    } else {
      clearTokens();
      window.location.href = "/login";
    }
  }

  return response;
}

export async function loginStart(email: string) {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
  } catch (err) {
    throw wrapNetworkError(err);
  }
  if (!res.ok) {
    await throwApiError(res, "Login failed");
  }
  return parseJsonBody(res);
}

export async function loginPassword(email: string, password: string) {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
  } catch (err) {
    throw wrapNetworkError(err);
  }
  if (!res.ok) {
    await throwApiError(res, "Login failed");
  }
  return parseJsonBody(res);
}

export async function setupPassword(password: string, token: string) {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/auth/setup-password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ password }),
    });
  } catch (err) {
    throw wrapNetworkError(err);
  }
  if (!res.ok) {
    await throwApiError(res, "Password setup failed");
  }
  return parseJsonBody(res);
}

export async function getMe() {
  const res = await apiFetch("/api/user/me");
  if (!res.ok) {
    await throwApiError(res, "Failed to fetch user");
  }
  return parseJsonBody(res);
}

export async function getConfig() {
  const res = await apiFetch("/api/user/config");
  if (!res.ok) {
    await throwApiError(res, "Failed to fetch config");
  }
  return parseJsonBody(res);
}
