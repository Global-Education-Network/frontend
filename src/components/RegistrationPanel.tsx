import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls, type PanInfo } from "motion/react";
import { toast } from "sonner";
import { Ban, KeyRound, RotateCcw, UserPlus, X } from "lucide-react";
import {
  createAccount,
  deactivateRegistration,
  logOut,
  reactivateRegistration,
  setRegistrationPassword,
  updateRegistration,
  updateRegistrationConfig,
} from "../api/client";
import { HandledError, getUserMessage, isApiError } from "../api/errors";
import type { Registration, RegistrationPatch, UserConfig } from "../api/types";
import { formatDate, initials } from "../lib/format";
import { project, spring } from "../lib/motion";
import { useEscape, useScrollLock } from "../lib/overlay";
import { useMediaQuery } from "../lib/useMediaQuery";
import InvoiceSettingsForm from "./InvoiceSettingsForm";
import { ConfirmDialog } from "./Overlay";
import { AccountBadge, DeactivatedBadge, YouBadge } from "./RegistrationBadges";
import { Button, Message, PasswordField, Reveal, SegmentedControl, Switch, TextArea, TextField } from "./ui";

type Tab = "details" | "invoice" | "account";

interface PanelProps {
  registration: Registration;
  isSelf: boolean;
  onClose: () => void;
  onUpdated: (registration: Registration) => void;
  /** Reload the list (after changes that don't return a registration). */
  onReload: () => void;
  /** Handles 403 "Insufficient permissions". Returns true when it did. */
  onAdminError: (err: unknown) => boolean;
}

/**
 * Slide-over from the right on wide screens, bottom sheet on small ones.
 * Both can be dragged away by the header and leave along the path they came in on.
 */
export default function RegistrationPanel(props: PanelProps) {
  const { registration: reg, isSelf, onClose } = props;
  const wide = useMediaQuery("(min-width: 768px)");
  const dragControls = useDragControls();
  const panelRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<Tab>("details");

  useScrollLock();
  useEscape(onClose);
  useEffect(() => panelRef.current?.focus(), []);

  const axis = wide ? "x" : "y";
  const offscreen = wide ? { x: "100%" } : { y: "100%" };

  function startDrag(e: React.PointerEvent) {
    // Buttons in the header stay clickable; drag from anywhere else on it.
    if ((e.target as HTMLElement).closest("button, a, input")) return;
    dragControls.start(e);
  }

  function handleDragEnd(_: PointerEvent, info: PanInfo) {
    const size = (wide ? panelRef.current?.offsetWidth : panelRef.current?.offsetHeight) ?? 400;
    const offset = info.offset[axis];
    const velocity = info.velocity[axis];
    // Where the flick would come to rest decides close vs. stay, not where the finger let go.
    if (offset + project(velocity) > size * 0.5) onClose();
  }

  return createPortal(
    <div className="fixed inset-0 z-50">
      <motion.div
        className="absolute inset-0 bg-scrim"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={spring.default}
        onClick={onClose}
      />
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Registration: ${reg.name}`}
        tabIndex={-1}
        initial={offscreen}
        animate={{ x: 0, y: 0 }}
        exit={offscreen}
        transition={spring.default}
        drag={axis}
        dragControls={dragControls}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0, left: 0, right: 0 }}
        dragElastic={wide ? { left: 0.04, right: 1 } : { top: 0.04, bottom: 1 }}
        dragTransition={{ bounceStiffness: 500, bounceDamping: 40 }}
        onDragEnd={handleDragEnd}
        className={
          "material-panel absolute flex flex-col overflow-hidden border-fill/10 shadow-2xl shadow-black/15 dark:shadow-black/60 outline-none " +
          (wide
            ? "inset-y-0 right-0 w-full max-w-xl border-l"
            : "inset-x-0 bottom-0 max-h-[92dvh] rounded-t-3xl border-t")
        }
      >
        <header
          onPointerDown={startDrag}
          className="flex-shrink-0 cursor-grab touch-none select-none border-b border-fill/[0.06] px-6 pb-4 pt-3 active:cursor-grabbing"
        >
          {!wide && <div aria-hidden className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-fill/20" />}
          <div className={"flex items-start gap-4 " + (wide ? "pt-3" : "")}>
            <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-accent/15 text-sm font-semibold text-accent-light">
              {initials(reg.name)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-lg font-semibold tracking-tight text-text-primary">{reg.name}</h2>
                {isSelf && <YouBadge />}
              </div>
              <p className="truncate text-sm text-text-secondary">{reg.email}</p>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-placeholder">
                {reg.deactivated_at ? (
                  <DeactivatedBadge since={formatDate(reg.deactivated_at)} />
                ) : (
                  <AccountBadge hasAccount={reg.has_account} />
                )}
                <span>Registered {formatDate(reg.created_at)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="-mr-2 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-fill/10 hover:text-text-primary active:scale-95 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <SegmentedControl<Tab>
            ariaLabel="Registration sections"
            layoutId="panel-tab"
            className="mt-5 flex w-full"
            value={tab}
            onChange={setTab}
            options={[
              { value: "details", label: "Details" },
              { value: "invoice", label: "Invoice settings" },
              { value: "account", label: "Account" },
            ]}
          />
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={spring.snappy}
              className="px-6 pt-6"
            >
              {tab === "details" && <DetailsTab {...props} />}
              {tab === "invoice" && <InvoiceTab {...props} onGoToAccount={() => setTab("account")} />}
              {tab === "account" && <AccountTab {...props} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </div>,
    document.body
  );
}

/** Sticky action bar at the bottom of the scrolling panel body. */
function PanelFooter({ children }: { children: React.ReactNode }) {
  return (
    <div className="material-bar sticky bottom-0 -mx-6 mt-8 flex items-center justify-end gap-2 border-t border-fill/[0.06] px-6 py-4">
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Details
// ---------------------------------------------------------------------------

interface DetailsForm {
  name: string;
  email: string;
  country_dialing_code: string;
  contact: string;
  contributions: string[];
  donation_commitment: string;
  currency: string;
  contact_permission: boolean;
  feedback: string;
}

function toForm(r: Registration): DetailsForm {
  return {
    name: r.name,
    email: r.email,
    country_dialing_code: r.country_dialing_code ?? "",
    contact: r.contact ?? "",
    contributions: r.contributions ?? [],
    donation_commitment: r.donation_commitment ?? "",
    currency: r.currency ?? "",
    contact_permission: r.contact_permission,
    feedback: r.feedback ?? "",
  };
}

const NULLABLE = ["country_dialing_code", "contact", "donation_commitment", "currency", "feedback"] as const;

/** Trimmed, with empty optional text as null: how a value is sent. */
const optional = (value: string | null | undefined) => value?.trim() || null;

/**
 * Only changed fields. Both sides are normalised the same way, so stored values with
 * stray spaces or "" instead of null don't count as edits. Empty optional fields go as null.
 */
function buildPatch(r: Registration, f: DetailsForm): RegistrationPatch {
  const patch: RegistrationPatch = {};
  if (f.name.trim() !== r.name.trim()) patch.name = f.name.trim();
  if (f.email.trim() !== r.email.trim()) patch.email = f.email.trim();
  if (f.contact_permission !== r.contact_permission) patch.contact_permission = f.contact_permission;
  if (f.contributions.join("\u0000") !== (r.contributions ?? []).join("\u0000")) patch.contributions = f.contributions;
  for (const key of NULLABLE) {
    const next = optional(f[key]);
    if (next !== optional(r[key])) patch[key] = next;
  }
  return patch;
}

function DetailsTab({ registration: reg, isSelf, onUpdated, onReload, onAdminError }: PanelProps) {
  const [form, setForm] = useState(() => toForm(reg));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmingEmail, setConfirmingEmail] = useState(false);

  const patch = buildPatch(reg, form);
  const dirty = Object.keys(patch).length > 0;

  function set<K extends keyof DetailsForm>(key: K, value: DetailsForm[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => {
      if (!e[key]) return e;
      const next = { ...e };
      delete next[key];
      return next;
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!dirty) return;
    if (patch.email !== undefined) setConfirmingEmail(true);
    else void save();
  }

  async function save() {
    setConfirmingEmail(false);
    setSaving(true);
    setFormError("");
    const emailChanged = patch.email !== undefined;
    try {
      const updated = await updateRegistration(reg.id, patch);
      onUpdated(updated);
      setForm(toForm(updated));
      setErrors({});
      toast.success("Details saved");
      if (isSelf && emailChanged) {
        toast("You changed your own login email", {
          description: "Log out and in again: this session still uses the old email.",
          duration: 10000,
          action: { label: "Log out", onClick: () => void logOut() },
        });
      }
    } catch (err) {
      if (onAdminError(err)) return;
      if (isApiError(err, 409)) {
        setErrors({ email: err.message });
      } else if (isApiError(err, 422) && Object.keys(err.fieldErrors).length > 0) {
        setErrors(err.fieldErrors);
      } else if (isApiError(err, 404)) {
        toast.error(err.message);
        onReload();
      } else {
        setFormError(getUserMessage(err));
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Name" required value={form.name} onChange={(e) => set("name", e.target.value)} error={errors.name} />
        <TextField
          label="Email"
          type="email"
          required
          value={form.email}
          onChange={(e) => set("email", e.target.value)}
          error={errors.email}
          hint={reg.has_account ? "Also their login email" : undefined}
        />
      </div>

      <div className="grid grid-cols-[7rem_1fr] gap-3">
        <TextField
          label="Country code"
          placeholder="+47"
          inputMode="tel"
          value={form.country_dialing_code}
          onChange={(e) => set("country_dialing_code", e.target.value)}
          error={errors.country_dialing_code}
        />
        <TextField
          label="Contact"
          inputMode="tel"
          value={form.contact}
          onChange={(e) => set("contact", e.target.value)}
          error={errors.contact}
        />
      </div>

      <div className="grid grid-cols-[1fr_7rem] gap-3">
        <TextField
          label="Donation commitment"
          inputMode="decimal"
          placeholder="0.00"
          value={form.donation_commitment}
          onChange={(e) => set("donation_commitment", e.target.value)}
          error={errors.donation_commitment}
        />
        <TextField
          label="Currency"
          placeholder="NOK"
          value={form.currency}
          onChange={(e) => set("currency", e.target.value.toUpperCase())}
          error={errors.currency}
        />
      </div>

      <ContributionsInput
        value={form.contributions}
        onChange={(v) => set("contributions", v)}
        error={errors.contributions}
      />

      <div className="rounded-xl border border-border px-4 py-3.5">
        <Switch
          label="Contact permission"
          description="May be contacted about the network"
          checked={form.contact_permission}
          onChange={(v) => set("contact_permission", v)}
        />
      </div>

      <TextArea
        label="Feedback"
        value={form.feedback}
        onChange={(e) => set("feedback", e.target.value)}
        error={errors.feedback}
      />

      <Reveal show={!!formError}>
        <Message tone="error">{formError}</Message>
      </Reveal>

      <PanelFooter>
        {dirty && !saving && (
          <Button variant="ghost" onClick={() => { setForm(toForm(reg)); setErrors({}); }}>
            Discard
          </Button>
        )}
        <Button type="submit" disabled={!dirty} loading={saving}>
          Save Changes
        </Button>
      </PanelFooter>

      <ConfirmDialog
        open={confirmingEmail}
        title="Change login email?"
        description={
          <>
            This changes {reg.name}'s login email to <span className="font-medium text-text-primary">{form.email.trim()}</span>.
            Their old email stops working.
          </>
        }
        confirmLabel="Change email"
        onConfirm={() => void save()}
        onCancel={() => setConfirmingEmail(false)}
      />
    </form>
  );
}

function ContributionsInput({
  value,
  onChange,
  error,
}: {
  value: string[];
  onChange: (value: string[]) => void;
  error?: string;
}) {
  const [draft, setDraft] = useState("");

  function commit() {
    const item = draft.trim();
    if (item && !value.includes(item)) onChange([...value, item]);
    setDraft("");
  }

  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-text-primary" htmlFor="contributions-input">
        Contributions
      </label>
      <div
        className={
          "flex flex-wrap items-center gap-1.5 rounded-xl border bg-bg-surface p-2 transition-[border-color,box-shadow] duration-200 focus-within:ring-4 " +
          (error
            ? "border-status-error/70 focus-within:ring-status-error/15"
            : "border-border focus-within:border-border-focus focus-within:ring-accent/15")
        }
      >
        <AnimatePresence initial={false}>
          {value.map((item) => (
            <motion.span
              key={item}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={spring.snappy}
              className="inline-flex max-w-full items-center gap-1 rounded-lg bg-fill/[0.07] py-1 pl-2.5 pr-1 text-sm text-text-primary"
            >
              <span className="truncate">{item}</span>
              <button
                type="button"
                aria-label={`Remove ${item}`}
                onClick={() => onChange(value.filter((v) => v !== item))}
                className="flex h-5 w-5 items-center justify-center rounded-md text-text-secondary hover:bg-fill/10 hover:text-text-primary cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.span>
          ))}
        </AnimatePresence>
        <input
          id="contributions-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              commit();
            } else if (e.key === "Backspace" && !draft && value.length) {
              onChange(value.slice(0, -1));
            }
          }}
          placeholder={value.length ? "Add another" : "Type and press Enter"}
          className="min-w-32 flex-1 bg-transparent px-1.5 py-1 text-base text-text-primary placeholder:text-text-placeholder focus:outline-none"
        />
      </div>
      <Reveal show={!!error}>
        <p className="pt-1.5 text-sm text-status-error">{error}</p>
      </Reveal>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Invoice settings
// ---------------------------------------------------------------------------

function InvoiceTab({
  registration: reg,
  onUpdated,
  onReload,
  onAdminError,
  onGoToAccount,
}: PanelProps & { onGoToAccount: () => void }) {
  if (!reg.has_account || !reg.config) {
    return (
      <div className="flex flex-col items-center py-10 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-fill/5">
          <UserPlus className="h-6 w-6 text-text-secondary" />
        </div>
        <h3 className="font-semibold text-text-primary">No account yet</h3>
        <p className="mt-1 max-w-xs text-sm text-text-secondary text-pretty">
          Invoice settings are available once {reg.name} has an account.
        </p>
        <Button variant="secondary" size="sm" className="mt-5" onClick={onGoToAccount}>
          Create account
        </Button>
      </div>
    );
  }

  async function save(changes: Partial<UserConfig>) {
    try {
      const config = await updateRegistrationConfig(reg.id, changes);
      onUpdated({ ...reg, config });
      return config;
    } catch (err) {
      // Already reported (and navigating away): don't let the form toast it again.
      if (onAdminError(err)) throw new HandledError();
      if (isApiError(err, 404)) onReload();
      throw err;
    }
  }

  return (
    <div className="pb-6">
      <InvoiceSettingsForm
        mode="admin"
        idPrefix={`registration-${reg.id}`}
        initial={reg.config}
        onSave={save}
        successMessage={`Invoice settings saved for ${reg.name}`}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Account
// ---------------------------------------------------------------------------

function AccountTab(props: PanelProps) {
  return (
    <div className="pb-6">
      {/* While deactivated, create account / set password would only return 409. */}
      {!props.registration.deactivated_at && <PasswordSection {...props} />}
      <AccessSection {...props} />
    </div>
  );
}

function PasswordSection({ registration: reg, onReload, onAdminError }: PanelProps) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<{ name: string; email: string } | null>(null);
  const [confirmingReplace, setConfirmingReplace] = useState(false);

  const creating = !reg.has_account;

  function handleSubmit(e: React.FormEvent) {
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
    // Replacing a working password locks the person out until they get the new one: confirm first.
    if (creating) void submit();
    else setConfirmingReplace(true);
  }

  async function submit() {
    setConfirmingReplace(false);
    setSaving(true);
    try {
      if (creating) {
        const res = await createAccount(reg.id, password);
        setCreated({ name: reg.name, email: res.email });
        onReload();
      } else {
        await setRegistrationPassword(reg.id, password);
        toast.success("Password updated", {
          description: `${reg.name} is logged out on every device within the hour. Share the new password with them.`,
        });
      }
      setPassword("");
      setConfirm("");
    } catch (err) {
      if (onAdminError(err)) return;
      // 409: already set up · 404 on PUT: no account yet. Either way our row is stale.
      if (isApiError(err, 409) || (isApiError(err, 404) && !creating)) onReload();
      setError(getUserMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Ties the new password to this person in password managers, not to the admin's own login. */}
      <input type="email" name="username" autoComplete="username" value={reg.email} readOnly hidden />
      <Reveal show={!!created}>
        <Message tone="success">
          <p>
            Account created. {created?.name} can now log in with{" "}
            <span className="font-medium break-all">{created?.email}</span> and this password.
          </p>
          <p className="mt-1 text-text-secondary">No email is sent: share the password with them yourself.</p>
        </Message>
      </Reveal>

      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-accent/10">
          {creating ? <UserPlus className="h-5 w-5 text-accent-light" /> : <KeyRound className="h-5 w-5 text-accent-light" />}
        </div>
        <div>
          <h3 className="font-semibold text-text-primary">{creating ? "Create an account" : "Set a new password"}</h3>
          <p className="mt-0.5 text-sm text-text-secondary text-pretty">
            {creating
              ? `Choose a password for ${reg.name}. They'll log in with ${reg.email} and this password. No magic link is sent.`
              : `Replaces ${reg.name}'s current password and logs them out on every device. They'll need the new one to log in.`}
          </p>
        </div>
      </div>

      <PasswordField
        label="Password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="At least 6 characters"
        error={error}
      />
      <PasswordField
        label="Confirm password"
        autoComplete="new-password"
        value={confirm}
        onChange={(e) => {
          setConfirm(e.target.value);
          setConfirmError("");
        }}
        placeholder="Repeat the password"
        error={confirmError}
      />

      <div className="flex justify-end pt-2">
        <Button type="submit" loading={saving} disabled={!password || !confirm}>
          {creating ? "Create account" : "Set new password"}
        </Button>
      </div>

      <ConfirmDialog
        open={confirmingReplace}
        title="Replace password?"
        description={`${reg.name}'s current password stops working and they're logged out on every device within the hour. Share the new one with them.`}
        confirmLabel="Replace password"
        onConfirm={() => void submit()}
        onCancel={() => setConfirmingReplace(false)}
      />
    </form>
  );
}

/** Deactivate (locks them out, keeps their data) or, once deactivated, reactivate. */
function AccessSection({ registration: reg, isSelf, onUpdated, onReload, onAdminError }: PanelProps) {
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const deactivated = !!reg.deactivated_at;

  // You can't lock yourself out, and the backend refuses it anyway.
  if (isSelf && !deactivated) return null;

  async function run(action: "deactivate" | "reactivate") {
    setConfirming(false);
    setSaving(true);
    try {
      const updated = action === "deactivate" ? await deactivateRegistration(reg.id) : await reactivateRegistration(reg.id);
      onUpdated(updated);
      if (action === "deactivate") {
        toast.success(`${reg.name} deactivated`, { description: "They're logged out and can't log in until reactivated." });
      } else {
        toast.success(`${reg.name} reactivated`, {
          description: reg.has_account ? "They can log in again with their existing password." : undefined,
        });
      }
    } catch (err) {
      if (onAdminError(err)) return;
      // 409 "Already deactivated / active" or 404: someone else changed it; our row is stale.
      if (isApiError(err, 409) || isApiError(err, 404)) onReload();
      toast.error(getUserMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className={deactivated ? "" : "mt-10 border-t border-border pt-6"}>
      <div className="flex items-start gap-3">
        <div
          className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${
            deactivated ? "bg-status-error/10" : "bg-fill/[0.05]"
          }`}
        >
          <Ban className={`h-5 w-5 ${deactivated ? "text-status-error" : "text-text-secondary"}`} />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-text-primary">
            {deactivated ? `Deactivated on ${formatDate(reg.deactivated_at!)}` : "Deactivate"}
          </h3>
          <p className="mt-0.5 text-sm text-text-secondary text-pretty">
            {deactivated
              ? `${reg.name} can't log in, use email links or reset their password. Their details and settings are kept, and you can still edit them.`
              : `${reg.name} is logged out at once and can't log in until you reactivate them. Their details and settings are kept.`}
          </p>
        </div>
      </div>
      <div className="mt-5 flex justify-end">
        {deactivated ? (
          <Button loading={saving} onClick={() => void run("reactivate")}>
            <RotateCcw className="h-4 w-4" />
            Reactivate
          </Button>
        ) : (
          <Button variant="danger" loading={saving} onClick={() => setConfirming(true)}>
            <Ban className="h-4 w-4" />
            Deactivate
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={confirming}
        tone="danger"
        title={`Deactivate ${reg.name}?`}
        description={`${reg.name} will be logged out and can't log in until reactivated.`}
        confirmLabel="Deactivate"
        onConfirm={() => void run("deactivate")}
        onCancel={() => setConfirming(false)}
      />
    </section>
  );
}
