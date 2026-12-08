export function AccountBadge({ hasAccount }: { hasAccount: boolean }) {
  return hasAccount ? (
    <span className="inline-flex items-center gap-1.5 text-status-success">
      <span aria-hidden className="h-2 w-2 rounded-full bg-status-success" />
      Set up
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-text-secondary">
      <span aria-hidden className="h-2 w-2 rounded-full border border-text-secondary" />
      Not set up
    </span>
  );
}

/** Shown instead of the account state while someone is deactivated. */
export function DeactivatedBadge({ since }: { since?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-status-error">
      <span aria-hidden className="h-2 w-2 rounded-full bg-status-error" />
      Deactivated{since && <span className="text-text-secondary"> · {since}</span>}
    </span>
  );
}

export function YouBadge() {
  return (
    <span className="flex-shrink-0 rounded-md bg-accent/15 px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-accent-light">
      You
    </span>
  );
}
