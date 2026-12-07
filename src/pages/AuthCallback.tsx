import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import { resetPassword, setTokens, setupPassword } from "../api/client";
import { DEACTIVATED_DETAIL, getUserMessage, isApiError } from "../api/errors";
import { AuthHeading, AuthLayout, AuthSteps, Branding } from "../components/AuthLayout";
import { Button, Message, PasswordField, Reveal, TextLink } from "../components/ui";

const EXPIRED_DETAIL = "This link has expired. Request a new one";

interface LinkParams {
  accessToken: string | null;
  /** Our own wording for a failed link. Never the hash text: anyone can craft a link with any text. */
  linkError: string | null;
  isReset: boolean;
  /** The account the link is for, from the token. Display only: the backend verifies the token. */
  linkEmail: string | null;
}

function emailFromToken(token: string | null): string | null {
  try {
    const payload = token?.split(".")[1];
    if (!payload) return null;
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const email = (JSON.parse(json) as { email?: unknown }).email;
    return typeof email === "string" ? email : null;
  } catch {
    return null;
  }
}

function readHash(): LinkParams {
  const params = new URLSearchParams(window.location.hash.substring(1));
  const failed = params.has("error") || params.has("error_code");
  const accessToken = params.get("access_token");
  return {
    accessToken,
    linkError: failed
      ? params.get("error_code") === "otp_expired"
        ? "This link has expired or has already been used."
        : "This link isn't valid. It may have expired or already been used."
      : null,
    isReset: params.get("type") === "recovery",
    linkEmail: emailFromToken(accessToken),
  };
}

/** A dead end with one way out: the message and a link to get a new email. */
interface Failure {
  title?: string;
  message: string;
  linkLabel: string;
  to: string;
}

export default function AuthCallback() {
  const navigate = useNavigate();
  // Read once. The hash tokens live only in component state, never in localStorage.
  const [{ accessToken, linkError, isReset, linkEmail }] = useState(readHash);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [loading, setLoading] = useState(false);

  const requestNew = isReset
    ? { linkLabel: "Request a new link", to: "/forgot-password" }
    : { linkLabel: "Request a new link", to: "/login" }; // entering the email again sends a new link

  const [failure, setFailure] = useState<Failure | null>(() =>
    linkError ? { message: linkError, ...requestNew } : null
  );

  // Remove the tokens from the address bar and browser history.
  useEffect(() => {
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  if (!accessToken && !linkError) return <Navigate to="/login" replace />;

  const copy = isReset
    ? { title: "Choose a New Password", subtitle: "You'll be signed out on your other devices", cta: "Save Password" }
    : { title: "Set Your Password", subtitle: "Choose a password for future logins", cta: "Set Password" };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setConfirmError("");

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    if (password !== confirm) {
      setConfirmError("Passwords don't match");
      return;
    }
    if (!accessToken) return;

    setLoading(true);
    try {
      const data = isReset ? await resetPassword(password, accessToken) : await setupPassword(password, accessToken);
      // Store the NEW tokens, not the ones from the link.
      setTokens(data.access_token, data.refresh_token);
      navigate("/", { replace: true });
    } catch (err) {
      setLoading(false);
      if (isApiError(err, 403) && err.detail === DEACTIVATED_DETAIL) {
        setFailure({
          title: "Account deactivated",
          message: `${DEACTIVATED_DETAIL}. Contact an administrator if you think this is a mistake.`,
          linkLabel: "Back to login",
          to: "/login",
        });
      } else if (isApiError(err, 401) || (isApiError(err, 403) && err.detail === EXPIRED_DETAIL)) {
        setFailure({ message: "This link has expired.", ...requestNew });
      } else if (isApiError(err, 409) && !isReset) {
        navigate("/login", { replace: true, state: { message: "Account already set up. Sign in with your password." } });
      } else if (isApiError(err, 403) || isApiError(err, 404)) {
        setFailure({ message: getUserMessage(err), linkLabel: "Back to login", to: "/login" });
      } else {
        setError(getUserMessage(err));
      }
    }
  }

  return (
    <AuthLayout>
      <AuthSteps step={failure ? "failure" : "form"}>
        {failure ? (
          <div className="text-center">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border border-status-error/25 bg-status-error/10">
              <AlertCircle className="h-9 w-9 text-status-error" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-text-primary">{failure.title ?? "Link not valid"}</h1>
            <p className="mx-auto mt-3 mb-8 max-w-sm text-base text-text-secondary text-pretty">{failure.message}</p>
            <TextLink onClick={() => navigate(failure.to, { replace: true })}>{failure.linkLabel}</TextLink>
          </div>
        ) : (
          <>
            <Branding />
            <AuthHeading
              title={copy.title}
              subtitle={
                <>
                  {copy.subtitle}
                  {/* Shows whose account this is, so a link someone else sent is easy to spot. */}
                  {linkEmail && (
                    <span className="mt-3 block text-sm">
                      For <span className="font-medium break-all text-text-primary">{linkEmail}</span>
                    </span>
                  )}
                </>
              }
            />
            <form onSubmit={handleSubmit} className="space-y-6">
              {linkEmail && (
                <input type="email" name="email" autoComplete="username" value={linkEmail} readOnly hidden />
              )}
              <PasswordField
                label="Password"
                autoComplete="new-password"
                autoFocus
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
              />
              <PasswordField
                label="Confirm Password"
                autoComplete="new-password"
                required
                value={confirm}
                onChange={(e) => {
                  setConfirm(e.target.value);
                  setConfirmError("");
                }}
                placeholder="Repeat your password"
                error={confirmError}
              />
              <div>
                <Button type="submit" fullWidth loading={loading}>
                  {copy.cta}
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
      </AuthSteps>
    </AuthLayout>
  );
}
