import { API_URL } from "./client";

/**
 * The backend runs on Render's free plan: it sleeps after 15 minutes without traffic, and the
 * next request then waits about a minute while it starts. Waking it as soon as someone opens
 * (or comes back to) the page hides most of that wait behind reading and typing.
 *
 * Only on real visits, never on a timer: keeping it awake with pings counts as abuse of the free plan.
 */
const WARMUP_AFTER_IDLE_MS = 10 * 60 * 1000; // a bit under Render's 15-minute sleep
let lastWarmup = 0;

export function warmUpBackend() {
  lastWarmup = Date.now();
  // Fire and forget, result ignored: if it fails, the next real request wakes it anyway.
  // Plain fetch, not apiFetch (no token, no refresh/logout handling), and no custom headers,
  // so the browser sends it straight away without a CORS preflight.
  fetch(`${API_URL}/health`).catch(() => {});
}

/** Wake it now, and again when a tab that sat idle long enough for it to fall asleep is shown. */
export function startBackendWarmup() {
  warmUpBackend();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && Date.now() - lastWarmup > WARMUP_AFTER_IDLE_MS) {
      warmUpBackend();
    }
  });
}
