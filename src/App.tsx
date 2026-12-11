import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import AdminRoute from "./components/AdminRoute";
import AppShell, { HomeRedirect } from "./components/AppShell";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminPanel from "./pages/AdminPanel";
import AuthCallback from "./pages/AuthCallback";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import LoginPage from "./pages/LoginPage";
import MyAccount from "./pages/MyAccount";

export default function App() {
  const { pathname, hash } = useLocation();

  // Supabase sends email links to the project's Site URL, which may be the bare frontend URL.
  // Forward the hash to /auth/callback before ProtectedRoute sends the user to /login.
  if (pathname !== "/auth/callback" && /(^#|&)(access_token|error)=/.test(hash)) {
    return <Navigate to={`/auth/callback${hash}`} replace />;
  }

  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route index element={<HomeRedirect />} />
          <Route path="account" element={<MyAccount />} />
          <Route path="admin" element={<AdminRoute />}>
            <Route index element={<Navigate to="registrations" replace />} />
            <Route path="registrations" element={<AdminPanel />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {/* Never send the URL hash: Supabase auth links carry access and refresh tokens there. */}
      <Analytics beforeSend={(event) => ({ ...event, url: event.url.split("#")[0] })} />
    </>
  );
}
