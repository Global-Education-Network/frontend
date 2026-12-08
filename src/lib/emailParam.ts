import { useEffect, useState } from "react";

/** `?email=` from a link, or null if absent or not shaped like an email. */
function readEmailParam(): string | null {
  const value = new URLSearchParams(window.location.search).get("email")?.trim();
  if (!value || value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return null;
  return value;
}

/**
 * Pre-fills the email when another site links here, e.g. /login?email=ada@example.com.
 * Only fills the field: the user still presses Continue. Submitting on load would let anyone
 * craft a link that sends sign-in emails to someone else's inbox.
 * The parameter is then removed from the address bar, so the email doesn't linger in history.
 */
export function useEmailParam(): string | null {
  const [email] = useState(readEmailParam);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("email")) return;
    url.searchParams.delete("email");
    // Keep React Router's history state.
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }, []);

  return email;
}
