import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { AnimatePresence } from "motion/react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { getAccessToken } from "../api/client";
import { CurrentUserProvider, useCurrentUser } from "../context/CurrentUser";
import { homeFor, rememberPage } from "../lib/navigation";
import { useMediaQuery } from "../lib/useMediaQuery";
import { MobileTopBar, SidebarColumn, SidebarDrawer } from "./Sidebar";
import { Button, Skeleton } from "./ui";

export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 pt-6 sm:px-8 lg:pt-10" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-48 w-full rounded-2xl" />
      <Skeleton className="h-72 w-full rounded-2xl" />
    </div>
  );
}

function ShellContent() {
  const { user, loading, error, reload } = useCurrentUser();

  if (loading) return <PageSkeleton />;

  if (!user) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center px-4">
        <div className="max-w-md text-center">
          <AlertCircle className="mx-auto mb-4 h-12 w-12 text-status-error" />
          <h1 className="mb-2 text-xl font-semibold text-text-primary">Couldn't load your account</h1>
          <p className="mb-6 text-text-secondary">{error}</p>
          <Button onClick={() => void reload()}>
            <RefreshCw className="h-4 w-4" />
            Try again
          </Button>
        </div>
      </div>
    );
  }

  return <Outlet />;
}

/** "/" goes to the first page of the mode the user was last in. */
export function HomeRedirect() {
  const { user } = useCurrentUser();
  return <Navigate to={homeFor(user?.role === "admin")} replace />;
}

function Shell() {
  const { pathname } = useLocation();
  const wide = useMediaQuery("(min-width: 1024px)");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (pathname !== "/") rememberPage(pathname);
  }, [pathname]);

  return (
    <div className="min-h-dvh bg-bg-primary">
      {wide ? (
        <SidebarColumn />
      ) : (
        <>
          <MobileTopBar menuOpen={menuOpen} onOpenMenu={() => setMenuOpen(true)} />
          <AnimatePresence>{menuOpen && <SidebarDrawer onClose={() => setMenuOpen(false)} />}</AnimatePresence>
        </>
      )}
      <main className="lg:pl-64">
        <ShellContent />
      </main>
    </div>
  );
}

/** Sidebar on the left (a drawer on phones), the current page on the right. */
export default function AppShell() {
  // Logging out in one tab logs out every tab, instead of leaving loaded data on screen.
  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if ((e.key === "access_token" || e.key === null) && !getAccessToken()) {
        window.location.href = "/login";
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return (
    <CurrentUserProvider>
      <Shell />
    </CurrentUserProvider>
  );
}
