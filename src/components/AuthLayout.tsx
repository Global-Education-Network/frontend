import { AnimatePresence, motion } from "motion/react";
import { Mail } from "lucide-react";
import { materialize, spring } from "../lib/motion";
import { BrandMark, BrandName } from "./Brand";

/** Centered column for /login, /auth/callback and /forgot-password. */
export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-bg-primary">
      {/* Static ambient light behind the card. Doesn't move, so it's fine with reduced motion. */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[-20%] h-[36rem] w-[36rem] -translate-x-1/2 rounded-full bg-accent/[0.12] blur-[120px]"
      />
      <main className="relative flex min-h-dvh items-center justify-center px-5 py-12">
        <div className="w-full max-w-[28rem]">{children}</div>
      </main>
    </div>
  );
}

/**
 * Swaps between steps of an auth flow: the old step dissolves upward while the new one
 * materializes. popLayout keeps input live during the swap, so nothing is locked out.
 */
export function AuthSteps({ step, children }: { step: string; children: React.ReactNode }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.div key={step} {...materialize} transition={spring.default}>
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

export function Branding() {
  return (
    <div className="mb-8 flex items-center gap-2.5">
      <BrandMark />
      <BrandName className="text-[15px]" />
    </div>
  );
}

export function AuthHeading({ title, subtitle }: { title: string; subtitle?: React.ReactNode }) {
  return (
    <div className="mb-8">
      <h1 className="text-3xl font-bold leading-tight tracking-tight text-text-primary sm:text-4xl">{title}</h1>
      {subtitle && <p className="mt-2 text-base text-text-secondary text-pretty">{subtitle}</p>}
    </div>
  );
}

/** "Check your email" view, shared by login (magic link) and forgot password (reset link). */
export function CheckEmail({
  email,
  linkName,
  footer,
}: {
  email: string;
  linkName: string;
  footer: React.ReactNode;
}) {
  return (
    <div className="text-center">
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ ...spring.sheet, delay: 0.05 }}
        className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border border-accent/25 bg-accent/10"
      >
        <Mail className="h-9 w-9 text-accent-light" />
      </motion.div>
      <h1 className="text-3xl font-bold tracking-tight text-text-primary">Check your email</h1>
      <p className="mx-auto mt-3 mb-8 max-w-sm text-base text-text-secondary text-pretty">
        We've sent a {linkName} to <span className="font-semibold break-all text-text-primary">{email}</span>. Click
        the link to continue.
      </p>
      {footer}
    </div>
  );
}
