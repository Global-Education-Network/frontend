import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { getMe, getConfig, clearTokens } from "../api/client";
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

  useEffect(() => {
    async function fetchData() {
      try {
        const [userData, configData] = await Promise.all([
          getMe(),
          getConfig(),
        ]);
        setUser(userData);
        setConfig(configData);
      } catch {
        clearTokens();
        navigate("/login", { replace: true });
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-accent animate-spin" />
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
