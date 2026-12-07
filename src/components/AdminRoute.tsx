import { Navigate, Outlet } from "react-router-dom";
import { useCurrentUser } from "../context/CurrentUser";
import { PageSkeleton } from "./AppShell";

/** Hides the admin pages from non-admins. Convenience only: the backend enforces the role. */
export default function AdminRoute() {
  const { user, loading } = useCurrentUser();
  if (loading) return <PageSkeleton />;
  if (user?.role !== "admin") return <Navigate to="/account" replace />;
  return <Outlet />;
}
