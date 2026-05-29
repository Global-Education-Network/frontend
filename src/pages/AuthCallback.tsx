import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, AlertCircle } from "lucide-react";
import { setupPassword, setTokens } from "../api/client";
import { ApiError, getUserMessage } from "../api/errors";

export default function AuthCallback() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [hashTokens, setHashTokens] = useState<{
    access: string;
    refresh: string;
  } | null>(null);

  useEffect(() => {
    const hash = window.location.hash.substring(1);
    const params = new URLSearchParams(hash);
    const accessToken = params.get("access_token");
    const refreshToken = params.get("refresh_token");

    if (!accessToken || !refreshToken) {
      navigate("/login", { replace: true });
      return;
    }

    setHashTokens({ access: accessToken, refresh: refreshToken });
  }, [navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (!hashTokens) return;

    setLoading(true);
    try {
      const data = await setupPassword(password, hashTokens.access);
      setTokens(data.access_token as string, data.refresh_token as string);
      navigate("/", { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.type === "conflict") {
        navigate("/login", { replace: true });
        return;
      }
      setError(getUserMessage(err));
    } finally {
      setLoading(false);
    }
  }

  if (!hashTokens) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-accent animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-primary flex items-center justify-center px-4">
      <div className="w-full max-w-[28rem]">
        <p className="text-accent-light text-sm tracking-[0.2em] uppercase mb-6">
          GLOBAL EDUCATION NETWORK
        </p>
        <h1 className="text-3xl font-bold text-white mb-2">
          Set Your Password
        </h1>
        <p className="text-text-secondary text-base mb-8">
          Choose a password for future logins
        </p>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm text-white font-medium mb-2">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              required
              minLength={6}
              className="bg-bg-surface border border-border rounded-lg py-3 px-4 w-full text-white placeholder:text-text-placeholder focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-border-focus transition-colors duration-200"
            />
          </div>
          <div>
            <label className="block text-sm text-white font-medium mb-2">
              Confirm Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat your password"
              required
              minLength={6}
              className="bg-bg-surface border border-border rounded-lg py-3 px-4 w-full text-white placeholder:text-text-placeholder focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-border-focus transition-colors duration-200"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="bg-accent hover:bg-accent-hover text-white font-medium py-3 px-6 rounded-lg w-full transition-colors duration-200 hover:shadow-lg hover:shadow-accent/20 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin mx-auto" />
            ) : (
              "Set Password"
            )}
          </button>
          {error && (
            <div className="flex items-center gap-2 text-status-error text-sm mt-1">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
