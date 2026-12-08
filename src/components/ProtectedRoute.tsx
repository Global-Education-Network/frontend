import { Navigate } from "react-router-dom";
import { getAccessToken } from "../api/client";

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  if (!getAccessToken()) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
