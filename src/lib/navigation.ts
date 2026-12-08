import { UserRound, Users, type LucideIcon } from "lucide-react";

/** Which side of the app the sidebar shows. Admins can switch; users only have "user". */
export type Mode = "user" | "admin";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

/**
 * The sidebar, per mode. To add a page: add its route in App.tsx (under /admin for admin pages)
 * and an item here.
 */
export const NAVIGATION: Record<Mode, NavSection[]> = {
  user: [{ title: "Account", items: [{ to: "/account", label: "My Account", icon: UserRound }] }],
  admin: [{ title: "Manage", items: [{ to: "/admin/registrations", label: "Registrations", icon: Users }] }],
};

const FIRST_PAGE: Record<Mode, string> = {
  user: NAVIGATION.user[0].items[0].to,
  admin: NAVIGATION.admin[0].items[0].to,
};

export function modeOf(pathname: string): Mode {
  return pathname === "/admin" || pathname.startsWith("/admin/") ? "admin" : "user";
}

// Switching modes returns to the page you were last on in that mode (this session).
const lastPage: Record<Mode, string> = { ...FIRST_PAGE };
const LAST_MODE_KEY = "last_mode";

/** Called on every navigation inside the app shell. */
export function rememberPage(pathname: string) {
  const mode = modeOf(pathname);
  lastPage[mode] = pathname;
  localStorage.setItem(LAST_MODE_KEY, mode);
}

export function pageFor(mode: Mode): string {
  return lastPage[mode];
}

/** Where "/" lands: admins return to the mode they last used. */
export function homeFor(isAdmin: boolean): string {
  return isAdmin && localStorage.getItem(LAST_MODE_KEY) === "admin" ? FIRST_PAGE.admin : FIRST_PAGE.user;
}
