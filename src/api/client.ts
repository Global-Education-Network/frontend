import { ApiError, DEACTIVATED_DETAIL, errorFromResponse } from "./errors";
import type {
  CreateAccountResponse,
  CurrentUser,
  LoginStartResponse,
  Registration,
  RegistrationPatch,
  TokenResponse,
  UserConfig,
} from "./types";

export const API_URL = import.meta.env.VITE_API_URL ?? "";

// ---------------------------------------------------------------------------
// Token storage
// ---------------------------------------------------------------------------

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

/** The session is already over (refresh failed) or unusable: drop the tokens and go to /login. */
function goToLogin(message?: string) {
  if (message) sessionStorage.setItem(LOGIN_MESSAGE_KEY, message);
  clearTokens();
  window.location.href = "/login";
}

// ---------------------------------------------------------------------------
// Message for the login page ("This account has been deactivated" after being signed out)
// ---------------------------------------------------------------------------

const LOGIN_MESSAGE_KEY = "login_message";

export function peekLoginMessage(): string | null {
  return sessionStorage.getItem(LOGIN_MESSAGE_KEY);
}

export function clearLoginMessage() {
  sessionStorage.removeItem(LOGIN_MESSAGE_KEY);
}

// ---------------------------------------------------------------------------
// Low-level fetch
// ---------------------------------------------------------------------------

async function send(path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(`${API_URL}${path}`, init);
  } catch {
    throw new ApiError("network", "Unable to connect. Check your internet connection and try again.");
  }
}

let refreshInFlight: Promise<string | null> | null = null;

/**
 * Returns a new access token, or null if the session is over (refresh token rejected).
 * Throws on a transient failure (network, 5xx, 429), so a blip doesn't log anyone out.
 * Every refresh rotates the refresh token, so concurrent 401s share one refresh.
 */
function refreshAccessToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const refreshToken = getRefreshToken();
      if (!refreshToken) return null;
      const res = await send("/api/auth/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
      if (res.ok) {
        const data = (await res.json()) as TokenResponse;
        setTokens(data.access_token, data.refresh_token);
        return data.access_token;
      }
      // Another tab may have rotated the token while we were refreshing with the old one:
      // its fresh tokens are already in storage, so use them instead of logging out.
      const current = getRefreshToken();
      if (current && current !== refreshToken) return getAccessToken();
      if (res.status === 401) return null;
      if (res.status === 403) {
        // Deactivated (or otherwise refused): the session is over either way.
        const body = await res.json().catch(() => null);
        if (body?.detail === DEACTIVATED_DETAIL) sessionStorage.setItem(LOGIN_MESSAGE_KEY, DEACTIVATED_DETAIL);
        return null;
      }
      throw await errorFromResponse(res, "Couldn't refresh your session");
    })().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

/** Authenticated fetch: adds the Bearer token, refreshes once on 401. */
export async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");

  const token = getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response = await send(path, { ...options, headers });

  if (response.status === 401) {
    const newToken = await refreshAccessToken();
    if (!newToken) {
      goToLogin();
      return response;
    }
    headers.set("Authorization", `Bearer ${newToken}`);
    response = await send(path, { ...options, headers });
  }

  // No account in our system, or the account was deactivated: drop the tokens,
  // or the login page would bounce straight back here.
  if (response.status === 403) {
    const body = await response.clone().json().catch(() => null);
    if (body?.detail === "User not found") goToLogin();
    if (body?.detail === DEACTIVATED_DETAIL) goToLogin(DEACTIVATED_DETAIL);
  }

  return response;
}

async function parse<T>(res: Response, fallback: string): Promise<T> {
  if (!res.ok) throw await errorFromResponse(res, fallback);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Unauthenticated JSON request, optionally with an explicit Bearer token (email-link tokens). */
async function publicRequest<T>(
  path: string,
  body: unknown,
  fallback: string,
  bearer?: string
): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (bearer) headers.Authorization = `Bearer ${bearer}`;
  const res = await send(path, { method: "POST", headers, body: JSON.stringify(body) });
  return parse<T>(res, fallback);
}

async function authedRequest<T>(
  path: string,
  fallback: string,
  method = "GET",
  body?: unknown
): Promise<T> {
  const res = await apiFetch(path, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return parse<T>(res, fallback);
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

/**
 * Ends the session at Supabase, so a copied refresh token stops working too, then goes to /login.
 * scope: "local" = this device, "global" = every device, "others" = every other device (stays here).
 * Best effort: offline or already ended, it still logs out locally.
 * Goes through apiFetch, so an expired access token is refreshed first and the call still lands.
 */
export async function logOut(scope: "local" | "global" | "others" = "local") {
  if (getAccessToken()) {
    await apiFetch("/api/auth/logout", { method: "POST", body: JSON.stringify({ scope }) }).catch(() => {});
  }
  if (scope === "others") return;
  goToLogin();
}

export function loginStart(email: string) {
  return publicRequest<LoginStartResponse>("/api/auth/login", { email }, "Login failed");
}

export function loginPassword(email: string, password: string) {
  return publicRequest<TokenResponse>("/api/auth/login", { email, password }, "Login failed");
}

/** First password, after the magic link. `linkToken` is the access token from the URL hash. */
export function setupPassword(password: string, linkToken: string) {
  return publicRequest<TokenResponse>(
    "/api/auth/setup-password",
    { password },
    "Couldn't set your password",
    linkToken
  );
}

/** New password, after the reset link. `linkToken` is the access token from the URL hash. */
export function resetPassword(password: string, linkToken: string) {
  return publicRequest<TokenResponse>(
    "/api/auth/reset-password",
    { password },
    "Couldn't set your password",
    linkToken
  );
}

export function forgotPassword(email: string) {
  return publicRequest<LoginStartResponse>(
    "/api/auth/forgot-password",
    { email },
    "Couldn't send the link"
  );
}

// ---------------------------------------------------------------------------
// Current user
// ---------------------------------------------------------------------------

export function getMe() {
  return authedRequest<CurrentUser>("/api/user/me", "Couldn't load your profile");
}

export function getConfig() {
  return authedRequest<UserConfig>("/api/user/config", "Couldn't load your settings");
}

export function updateConfig(changes: Partial<UserConfig>) {
  return authedRequest<UserConfig>("/api/user/config", "Couldn't save your settings", "PUT", changes);
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

export function getRegistrations() {
  return authedRequest<Registration[]>("/api/admin/registrations", "Couldn't load registrations");
}

export function updateRegistration(id: number, changes: RegistrationPatch) {
  return authedRequest<Registration>(
    `/api/admin/registrations/${id}`,
    "Couldn't save the details",
    "PATCH",
    changes
  );
}

export function updateRegistrationConfig(id: number, changes: Partial<UserConfig>) {
  return authedRequest<UserConfig>(
    `/api/admin/registrations/${id}/config`,
    "Couldn't save the invoice settings",
    "PATCH",
    changes
  );
}

export function createAccount(id: number, password: string) {
  return authedRequest<CreateAccountResponse>(
    `/api/admin/registrations/${id}/account`,
    "Couldn't create the account",
    "POST",
    { password }
  );
}

export function setRegistrationPassword(id: number, password: string) {
  return authedRequest<void>(
    `/api/admin/registrations/${id}/password`,
    "Couldn't set the password",
    "PUT",
    { password }
  );
}

/** Returns the registration with `deactivated_at` set. */
export function deactivateRegistration(id: number) {
  return authedRequest<Registration>(`/api/admin/registrations/${id}/deactivate`, "Couldn't deactivate", "POST");
}

/** Returns the registration with `deactivated_at: null`. */
export function reactivateRegistration(id: number) {
  return authedRequest<Registration>(`/api/admin/registrations/${id}/reactivate`, "Couldn't reactivate", "POST");
}
