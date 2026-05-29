import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, AlertCircle, RefreshCw } from "lucide-react";
import { getMe, getConfig, clearTokens } from "../api/client";
import { ApiError, getUserMessage } from "../api/errors";
import Navbar from "../components/Navbar";
import PersonalInfo from "../components/PersonalInfo";

interface UserData {
  id: string;
  email: string;
  name: string;
  role: string;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserData | null>(null);
  const [config, setConfig] = useState<Record<string, string> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [userData, configData] = await Promise.all([
        getMe(),
        getConfig(),
      ]);
      setUser(userData as unknown as UserData);
      setConfig(configData as unknown as Record<string, string>);
    } catch (err) {
      if (err instanceof ApiError && err.type === "auth") {
        clearTokens();
        navigate("/login", { replace: true });
        return;
      }
      setError(getUserMessage(err));
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-accent animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <AlertCircle className="w-12 h-12 text-status-error mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white mb-2">
            Failed to load dashboard
          </h2>
          <p className="text-text-secondary mb-6">{error}</p>
          <button
            onClick={fetchData}
            className="inline-flex items-center gap-2 bg-accent hover:bg-accent-hover text-white font-medium py-2.5 px-5 rounded-lg transition-colors duration-200 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!user || config === null) return null;

  return (
    <div className="min-h-screen bg-bg-primary">
      <Navbar userName={user.name} />
      <main className="pt-16">
        <div className="max-w-[56rem] mx-auto px-6 py-8">
          <h1 className="text-3xl font-bold text-white mb-8">Dashboard</h1>
          <PersonalInfo user={user} config={config} />
        </div>
      </main>
    </div>
  );
}
