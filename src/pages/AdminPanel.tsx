import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence } from "motion/react";
import { toast } from "sonner";
import { ChevronRight, RefreshCw, Search, Users } from "lucide-react";
import { getRegistrations } from "../api/client";
import { getUserMessage, isApiError } from "../api/errors";
import type { Registration } from "../api/types";
import Page from "../components/Page";
import RegistrationPanel from "../components/RegistrationPanel";
import { AccountBadge, DeactivatedBadge, YouBadge } from "../components/RegistrationBadges";
import { Button, Message, SegmentedControl, Skeleton } from "../components/ui";
import { useCurrentUser } from "../context/CurrentUser";
import { formatDate, sameEmail } from "../lib/format";

type Filter = "all" | "none" | "has" | "deactivated";

const ROW_GRID = "md:grid md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.5fr)_8rem_7.5rem_1rem] md:items-center md:gap-4";

export default function AdminPanel() {
  const navigate = useNavigate();
  const { user, reload: reloadUser } = useCurrentUser();
  const [registrations, setRegistrations] = useState<Registration[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  /** The role was removed: reload who we are and leave the admin view. */
  const handleAdminError = useCallback(
    (err: unknown) => {
      if (isApiError(err, 403) && err.detail === "Insufficient permissions") {
        toast.error("You no longer have admin access");
        setSelectedId(null);
        void reloadUser().then(() => navigate("/account", { replace: true }));
        return true;
      }
      return false;
    },
    [navigate, reloadUser]
  );

  const load = useCallback(async () => {
    try {
      setRegistrations(await getRegistrations());
      setError(null);
    } catch (err) {
      if (!handleAdminError(err)) setError(getUserMessage(err));
    }
  }, [handleAdminError]);

  useEffect(() => {
    let active = true;
    getRegistrations().then(
      (list) => active && setRegistrations(list),
      (err) => active && !handleAdminError(err) && setError(getUserMessage(err))
    );
    return () => {
      active = false;
    };
  }, [handleAdminError]);

  // Deactivated people only appear under "Deactivated"; the other tabs and counts leave them out.
  const counts = useMemo(() => {
    const list = registrations ?? [];
    const active = list.filter((r) => !r.deactivated_at);
    const has = active.filter((r) => r.has_account).length;
    return { all: active.length, has, none: active.length - has, deactivated: list.length - active.length };
  }, [registrations]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (registrations ?? []).filter((r) => {
      if ((filter === "deactivated") !== !!r.deactivated_at) return false;
      if (filter === "has" && !r.has_account) return false;
      if (filter === "none" && r.has_account) return false;
      return !q || r.name.toLowerCase().includes(q) || r.email.toLowerCase().includes(q);
    });
  }, [registrations, query, filter]);

  const selected = registrations?.find((r) => r.id === selectedId) ?? null;

  function replaceRow(updated: Registration) {
    setRegistrations((list) => list?.map((r) => (r.id === updated.id ? updated : r)) ?? null);
  }

  return (
    <Page
      width="wide"
      title="Registrations"
      subtitle="Everyone who has registered, newest first"
      actions={
        <label className="relative block sm:w-72">
          <span className="sr-only">Search name or email</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-placeholder" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or email"
            className="w-full rounded-xl border border-border bg-bg-surface py-2.5 pl-10 pr-4 text-base text-text-primary placeholder:text-text-placeholder transition-[border-color,box-shadow] duration-200 hover:border-fill/15 focus:border-border-focus focus:outline-none focus:ring-4 focus:ring-accent/15 sm:text-sm shadow-card"
          />
        </label>
      }
    >
      <SegmentedControl<Filter>
        semantics="radio"
        ariaLabel="Filter registrations"
        layoutId="admin-filter"
        className="mb-4 max-w-full overflow-x-auto"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: <>All <Count n={counts.all} /></> },
          { value: "none", label: <>No account <Count n={counts.none} /></> },
          { value: "has", label: <>Has account <Count n={counts.has} /></> },
          { value: "deactivated", label: <>Deactivated <Count n={counts.deactivated} /></> },
        ]}
      />

      <div className="overflow-hidden rounded-2xl border border-border bg-bg-surface shadow-card">
        <div
          className={`hidden border-b border-border px-5 py-3 text-xs font-medium uppercase tracking-wide text-text-placeholder ${ROW_GRID}`}
        >
          <span>Name</span>
          <span>Email</span>
          <span>Account</span>
          <span>Registered</span>
          <span />
        </div>

        {error ? (
          <div className="space-y-4 p-6">
            <Message tone="error">{error}</Message>
            <Button variant="secondary" size="sm" onClick={() => void load()}>
              <RefreshCw className="h-4 w-4" />
              Try again
            </Button>
          </div>
        ) : registrations === null ? (
          <ListSkeleton />
        ) : visible.length === 0 ? (
          <EmptyState searching={!!query.trim()} filter={filter} />
        ) : (
          <ul className="divide-y divide-border">
            {visible.map((r) => (
              <li key={r.id}>
                <RegistrationRow
                  registration={r}
                  isSelf={sameEmail(r.email, user?.email)}
                  selected={r.id === selectedId}
                  onOpen={() => setSelectedId(r.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <AnimatePresence>
        {selected && (
          <RegistrationPanel
            key={selected.id}
            registration={selected}
            isSelf={sameEmail(selected.email, user?.email)}
            onClose={() => setSelectedId(null)}
            onUpdated={replaceRow}
            onReload={() => void load()}
            onAdminError={handleAdminError}
          />
        )}
      </AnimatePresence>
    </Page>
  );
}

function Count({ n }: { n: number }) {
  return <span className="ml-1 tabular-nums opacity-70">({n})</span>;
}

function RegistrationRow({
  registration: r,
  isSelf,
  selected,
  onOpen,
}: {
  registration: Registration;
  isSelf: boolean;
  selected: boolean;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`group block w-full px-5 py-4 text-left transition-colors duration-150 hover:bg-bg-hover active:bg-bg-hover focus-visible:bg-bg-hover focus-visible:outline-none cursor-pointer ${ROW_GRID} ${
        selected ? "bg-bg-hover" : ""
      } ${r.deactivated_at ? "[&>*]:opacity-60" : ""}`}
    >
      <span className="flex min-w-0 items-center gap-2">
        <span className="truncate font-medium text-text-primary">{r.name}</span>
        {isSelf && <YouBadge />}
      </span>
      <span className="mt-0.5 block truncate text-sm text-text-secondary md:mt-0">{r.email}</span>
      <span className="mt-2 flex items-center justify-between text-sm md:mt-0 md:block">
        {r.deactivated_at ? (
          <span className="flex flex-col">
            <DeactivatedBadge />
            <span className="text-xs text-text-secondary tabular-nums">{formatDate(r.deactivated_at)}</span>
          </span>
        ) : (
          <AccountBadge hasAccount={r.has_account} />
        )}
        <span className="text-text-secondary tabular-nums md:hidden">{formatDate(r.created_at)}</span>
      </span>
      <span className="hidden text-sm text-text-secondary tabular-nums md:block">{formatDate(r.created_at)}</span>
      <ChevronRight className="hidden h-4 w-4 text-text-placeholder transition-transform duration-200 group-hover:translate-x-0.5 md:block" />
    </button>
  );
}

function ListSkeleton() {
  return (
    <div className="divide-y divide-border" aria-busy="true" aria-label="Loading registrations">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className={`space-y-2 px-5 py-4 md:space-y-0 ${ROW_GRID}`}>
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="hidden h-4 w-20 md:block" />
          <span />
        </div>
      ))}
    </div>
  );
}

function EmptyState({ searching, filter }: { searching: boolean; filter: Filter }) {
  const [title, text] = searching
    ? ["No matches", "Try a different name, email or filter."]
    : {
        all: ["No registrations yet", "New registrations will appear here."],
        none: ["Everyone has an account", "People without an account will appear here."],
        has: ["No accounts yet", "People with an account will appear here."],
        deactivated: ["No one is deactivated", "People you deactivate will appear here."],
      }[filter];
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-fill/5">
        <Users className="h-6 w-6 text-text-secondary" />
      </div>
      <p className="font-medium text-text-primary">{title}</p>
      <p className="mt-1 text-sm text-text-secondary">{text}</p>
    </div>
  );
}
