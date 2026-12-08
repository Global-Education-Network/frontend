import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

export type Theme = "light" | "dark";

const STORAGE_KEY = "theme";
const THEME_COLOR: Record<Theme, string> = { dark: "#0c0e13", light: "#f6f7f9" };

const listeners = new Set<() => void>();

function storedTheme(): Theme | null {
  const value = localStorage.getItem(STORAGE_KEY);
  return value === "light" || value === "dark" ? value : null;
}

function systemTheme(): Theme {
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function getTheme(): Theme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[theme]);
  listeners.forEach((notify) => notify());
}

/**
 * Follows the OS until the user flips the switch, then remembers their choice.
 * public/theme-init.js already set the attribute before paint; this keeps it in sync afterwards.
 */
export function initTheme() {
  apply(storedTheme() ?? systemTheme());
  window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => {
    if (!storedTheme()) apply(systemTheme());
  });
  // Another tab flipped it.
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY || e.key === null) apply(storedTheme() ?? systemTheme());
  });
}

export function setTheme(theme: Theme) {
  localStorage.setItem(STORAGE_KEY, theme);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Cross-fade the whole page so the brightness change is eased, not a flash.
  if (document.startViewTransition && !reduceMotion) {
    // flushSync so React-rendered parts (the switch, toasts) are in the new snapshot too.
    document.startViewTransition(() => flushSync(() => apply(theme)));
  } else {
    apply(theme);
  }
}

export function useTheme(): Theme {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    getTheme,
    () => "dark"
  );
}
