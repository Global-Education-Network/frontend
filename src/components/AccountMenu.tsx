import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronsUpDown, Loader2, Moon, Power } from "lucide-react";
import { logOut } from "../api/client";
import { useCurrentUser } from "../context/CurrentUser";
import { initials } from "../lib/format";
import { spring } from "../lib/motion";
import { useEscape } from "../lib/overlay";
import { setTheme, useTheme } from "../lib/theme";
import { ThemeSwitchTrack } from "./ThemeToggle";
import { Skeleton } from "./ui";

const ITEM =
  "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm font-medium outline-none transition-colors duration-100 cursor-pointer";

/** The profile card at the bottom of the sidebar. Opens a menu of account actions above it. */
export default function AccountMenu() {
  const { user } = useCurrentUser();
  const dark = useTheme() === "dark";
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  function close(returnFocus = true) {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }

  if (!user) {
    return (
      <div className="flex items-center gap-3 p-2">
        <Skeleton className="h-9 w-9 rounded-full" />
        <span className="flex-1 space-y-1.5">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-3 w-32" />
        </span>
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative">
      <AnimatePresence>
        {open && (
          <Menu id={menuId} menuRef={menuRef} rootRef={rootRef} onClose={close}>
            <button
              type="button"
              role="menuitemcheckbox"
              aria-checked={dark}
              onClick={() => setTheme(dark ? "light" : "dark")}
              className={`${ITEM} text-text-primary hover:bg-fill/[0.06] focus-visible:bg-fill/[0.06]`}
            >
              <Moon className="h-4 w-4 text-text-secondary" />
              <span className="flex-1">Dark mode</span>
              <ThemeSwitchTrack dark={dark} />
            </button>
            <div role="separator" className="mx-2 my-1 h-px bg-border" />
            <button
              type="button"
              role="menuitem"
              disabled={loggingOut}
              onClick={() => {
                setLoggingOut(true);
                void logOut();
              }}
              className={`${ITEM} text-status-error hover:bg-status-error/10 focus-visible:bg-status-error/10 disabled:cursor-default`}
            >
              {loggingOut ? <Loader2 className="h-4 w-4 animate-spin" /> : <Power className="h-4 w-4" />}
              {loggingOut ? "Logging out…" : "Log out"}
            </button>
          </Menu>
        )}
      </AnimatePresence>

      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => (open ? close() : setOpen(true))}
        className={`flex w-full items-center gap-3 rounded-xl p-2 text-left transition-[background-color,transform] duration-150 hover:bg-fill/[0.05] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 cursor-pointer ${
          open ? "bg-fill/[0.06]" : ""
        }`}
      >
        <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-accent/15 text-xs font-semibold text-accent-light">
          {initials(user.name)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-text-primary">{user.name}</span>
          <span className="block truncate text-xs text-text-secondary">{user.email}</span>
        </span>
        <ChevronsUpDown className="h-4 w-4 flex-shrink-0 text-text-placeholder" />
      </button>
    </div>
  );
}

interface MenuProps {
  id: string;
  menuRef: React.RefObject<HTMLDivElement | null>;
  rootRef: React.RefObject<HTMLDivElement | null>;
  onClose: (returnFocus?: boolean) => void;
  children: React.ReactNode;
}

/** Grows up out of the profile card, and shrinks back into it. */
function Menu({ id, menuRef, rootRef, onClose, children }: MenuProps) {
  // Capture, so Escape closes the menu and not also the mobile drawer around it.
  useEscape(() => onClose(), true);

  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  // Runs once on open: focus the first item, and close on a click anywhere else
  // (without stealing focus from what was clicked).
  useEffect(() => {
    items(menuRef.current)[0]?.focus();
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) closeRef.current(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [menuRef, rootRef]);

  function onKeyDown(e: React.KeyboardEvent) {
    const list = items(menuRef.current);
    const index = list.indexOf(document.activeElement as HTMLElement);
    const move = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: list.length - 1 }[e.key];
    if (move !== undefined) {
      e.preventDefault();
      list[(move + list.length) % list.length]?.focus();
    } else if (e.key === "Tab") {
      onClose(false);
    }
  }

  return (
    <motion.div
      ref={menuRef}
      id={id}
      role="menu"
      aria-label="Account"
      onKeyDown={onKeyDown}
      initial={{ opacity: 0, scale: 0.96, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 6 }}
      transition={spring.snappy}
      style={{ transformOrigin: "bottom center" }}
      className="material-panel absolute inset-x-0 bottom-full z-10 mb-2 rounded-xl border border-border p-1 shadow-xl shadow-black/10 dark:shadow-black/50"
    >
      {children}
    </motion.div>
  );
}

function items(menu: HTMLElement | null): HTMLElement[] {
  return Array.from(menu?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? []);
}
