import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Loader2, AlertCircle } from "lucide-react";
import { loginStart, loginPassword, setTokens } from "../api/client";

type LoginState = "email" | "check_email" | "password";

export default function LoginPage() {
  const navigate = useNavigate();
  const [state, setState] = useState<LoginState>("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await loginStart(email);
      if (data.action === "check_email") {
        setState("check_email");
      } else if (data.action === "password_required") {
        setState("password");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await loginPassword(email, password);
      setTokens(data.access_token, data.refresh_token);
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  function handleBackToEmail() {
    setState("email");
    setPassword("");
    setError("");
  }

  return (
    <div className="min-h-screen bg-bg-primary flex items-center justify-center px-4">
      <div className="w-full max-w-[28rem]">
        {state === "email" && (
          <div className="transition-all duration-200">
            <p className="text-accent-light text-sm tracking-[0.2em] uppercase mb-6">
              GLOBAL EDUCATION NETWORK
            </p>
            <h1 className="text-3xl font-bold text-white mb-2">
              Welcome Back
            </h1>
            <p className="text-text-secondary text-base mb-8">
              Enter your email to continue
            </p>
            <form onSubmit={handleEmailSubmit} className="space-y-6">
              <div>
                <label className="block text-sm text-white font-medium mb-2">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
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
                  "Continue"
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
        )}

        {state === "check_email" && (
          <div className="transition-all duration-200 text-center">
            <Mail className="w-16 h-16 text-accent mx-auto mb-6" />
            <h1 className="text-3xl font-bold text-white mb-2">
              Check your email
            </h1>
            <p className="text-text-secondary text-base mb-8">
              We've sent a magic link to{" "}
              <span className="font-semibold text-white">{email}</span>. Click
              the link to continue.
            </p>
            <button
              onClick={handleBackToEmail}
              className="text-accent hover:text-accent-light text-sm transition-colors duration-200 cursor-pointer"
            >
              Back to login
            </button>
          </div>
        )}

        {state === "password" && (
          <div className="transition-all duration-200">
            <p className="text-accent-light text-sm tracking-[0.2em] uppercase mb-6">
              GLOBAL EDUCATION NETWORK
            </p>
            <h1 className="text-3xl font-bold text-white mb-2">
              Welcome Back
            </h1>
            <p className="text-text-secondary text-base mb-8">{email}</p>
            <form onSubmit={handlePasswordSubmit} className="space-y-6">
              <div>
                <label className="block text-sm text-white font-medium mb-2">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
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
                  "Sign In"
                )}
              </button>
              {error && (
                <div className="flex items-center gap-2 text-status-error text-sm mt-1">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </form>
            <div className="mt-4 text-center">
              <button
                onClick={handleBackToEmail}
                className="text-accent hover:text-accent-light text-sm transition-colors duration-200 cursor-pointer"
              >
                Use a different email
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
