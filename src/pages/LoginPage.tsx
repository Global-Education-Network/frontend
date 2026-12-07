import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { clearLoginMessage, getAccessToken, loginPassword, loginStart, peekLoginMessage, setTokens } from "../api/client";
import { getUserMessage, isApiError } from "../api/errors";
import { useEmailParam } from "../lib/emailParam";
import { AuthHeading, AuthLayout, AuthSteps, Branding, CheckEmail } from "../components/AuthLayout";
import { Button, Message, PasswordField, Reveal, TextField, TextLink } from "../components/ui";

type Step = "email" | "check_email" | "password";

interface LoginLocationState {
  email?: string;
  message?: string;
}

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const incoming = (location.state ?? {}) as LoginLocationState;
  const linkedEmail = useEmailParam();

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState(incoming.email ?? linkedEmail ?? "");
  const [password, setPassword] = useState("");
  // Why they were signed out, e.g. "This account has been deactivated". Shown once.
  const [error, setError] = useState(() => peekLoginMessage() ?? "");
  const [notice, setNotice] = useState(incoming.message ?? "");
  const [loading, setLoading] = useState(false);

  useEffect(() => clearLoginMessage(), []);

  if (getAccessToken()) return <Navigate to="/" replace />;

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const data = await loginStart(email.trim());
      setStep(data.action === "check_email" ? "check_email" : "password");
    } catch (err) {
      setError(getUserMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await loginPassword(email.trim(), password);
      setTokens(data.access_token, data.refresh_token);
      navigate("/", { replace: true });
    } catch (err) {
      // 422 means the password was too short: don't reveal that, it's just wrong.
      setError(isApiError(err, 422) ? "Invalid email or password" : getUserMessage(err));
      setLoading(false);
    }
  }

  function backToEmail() {
    setStep("email");
    setPassword("");
    setError("");
  }

  return (
    <AuthLayout>
      <AuthSteps step={step}>
        {step === "email" && (
          <>
            <Branding />
            <AuthHeading title="Welcome Back" subtitle="Enter your email to continue" />
            <form onSubmit={handleEmailSubmit} className="space-y-6">
              <Reveal show={!!notice}>
                <Message tone="info">{notice}</Message>
              </Reveal>
              <TextField
                label="Email"
                type="email"
                autoComplete="email"
                inputMode="email"
                autoFocus
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
              <div>
                <Button type="submit" fullWidth loading={loading}>
                  Continue
                </Button>
                <Reveal show={!!error}>
                  <Message tone="error" className="mt-4">
                    {error}
                  </Message>
                </Reveal>
              </div>
            </form>
          </>
        )}

        {step === "check_email" && (
          <CheckEmail email={email} linkName="magic link" footer={<TextLink onClick={backToEmail}>Back to login</TextLink>} />
        )}

        {step === "password" && (
          <>
            <Branding />
            <AuthHeading title="Welcome Back" subtitle={<span className="break-all">{email}</span>} />
            <form onSubmit={handlePasswordSubmit} className="space-y-6">
              {/* Lets password managers pair the saved password with this email. */}
              <input type="email" name="email" autoComplete="username" value={email} readOnly hidden />
              <div>
                <PasswordField
                  label="Password"
                  autoComplete="current-password"
                  autoFocus
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                />
                <div className="mt-2 flex justify-end">
                  <TextLink onClick={() => navigate("/forgot-password", { state: { email } })}>
                    Forgot password?
                  </TextLink>
                </div>
              </div>
              <div>
                <Button type="submit" fullWidth loading={loading}>
                  Sign In
                </Button>
                <Reveal show={!!error}>
                  <Message tone="error" className="mt-4">
                    {error}
                  </Message>
                </Reveal>
              </div>
            </form>
            <div className="mt-6 text-center">
              <TextLink onClick={backToEmail}>Use a different email</TextLink>
            </div>
          </>
        )}
      </AuthSteps>
    </AuthLayout>
  );
}
