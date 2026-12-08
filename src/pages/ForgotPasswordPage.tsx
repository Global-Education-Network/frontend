import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { forgotPassword } from "../api/client";
import { getUserMessage } from "../api/errors";
import { AuthHeading, AuthLayout, AuthSteps, Branding, CheckEmail } from "../components/AuthLayout";
import { Button, Message, Reveal, TextField, TextLink } from "../components/ui";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const prefill = (location.state as { email?: string } | null)?.email ?? "";

  const [email, setEmail] = useState(prefill);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      // 404 and 400 carry a readable detail (400 usually says how long to wait).
      setError(getUserMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const backToLogin = (
    <TextLink onClick={() => navigate("/login", { state: { email } })}>Back to login</TextLink>
  );

  return (
    <AuthLayout>
      <AuthSteps step={sent ? "sent" : "form"}>
        {sent ? (
          <CheckEmail email={email} linkName="link" footer={backToLogin} />
        ) : (
          <>
            <Branding />
            <AuthHeading title="Reset your password" subtitle="Enter your email and we'll send you a link" />
            <form onSubmit={handleSubmit} className="space-y-6">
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
                  Send link
                </Button>
                <Reveal show={!!error}>
                  <Message tone="error" className="mt-4">
                    {error}
                  </Message>
                </Reveal>
              </div>
            </form>
            <div className="mt-6 text-center">{backToLogin}</div>
          </>
        )}
      </AuthSteps>
    </AuthLayout>
  );
}
