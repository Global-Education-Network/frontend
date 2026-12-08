import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { HandledError, getUserMessage } from "../api/errors";
import {
  INVOICE_FREQUENCIES,
  PAYMENT_METHODS,
  paymentMethodLabel,
  type InvoiceFrequency,
  type PaymentMethod,
  type UserConfig,
} from "../api/types";
import { spring } from "../lib/motion";
import { Button, CheckRow, RadioRow, SegmentedControl, Select } from "./ui";

function ordinal(n: number) {
  const suffix = n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th";
  return `${n}${suffix}`;
}

const DAYS = Array.from({ length: 28 }, (_, i) => i + 1);

/** Canonical order (Bank Transfer, Vipps, Wise), so "first" and comparisons are stable. */
function sortMethods(methods: PaymentMethod[]): PaymentMethod[] {
  return PAYMENT_METHODS.map((m) => m.value).filter((v) => methods.includes(v));
}

/** Only the fields that changed: PUT/PATCH leave omitted fields alone. */
function diffConfig(base: UserConfig, next: UserConfig, canEditAvailable: boolean): Partial<UserConfig> {
  const changes: Partial<UserConfig> = {};
  if (base.INVOICE_FREQUENCY !== next.INVOICE_FREQUENCY) changes.INVOICE_FREQUENCY = next.INVOICE_FREQUENCY;
  if (base.PREFERRED_DATE_FOR_INVOICE !== next.PREFERRED_DATE_FOR_INVOICE)
    changes.PREFERRED_DATE_FOR_INVOICE = next.PREFERRED_DATE_FOR_INVOICE;
  if (base.PREFERRED_PAYMENT_METHOD !== next.PREFERRED_PAYMENT_METHOD)
    changes.PREFERRED_PAYMENT_METHOD = next.PREFERRED_PAYMENT_METHOD;
  // Users can't change what they're offered: never send it from My Account.
  if (canEditAvailable) {
    const a = sortMethods(base.AVAILABLE_PAYMENT_METHODS).join();
    const b = sortMethods(next.AVAILABLE_PAYMENT_METHODS).join();
    if (a !== b) changes.AVAILABLE_PAYMENT_METHODS = sortMethods(next.AVAILABLE_PAYMENT_METHODS);
  }
  return changes;
}

function SettingRow({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-3 py-5 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,14rem)_1fr] sm:items-start sm:gap-6">
      <div className="sm:pt-2">
        <p className="text-sm font-medium text-text-primary">{label}</p>
        {hint && <p className="mt-0.5 text-sm text-text-secondary">{hint}</p>}
      </div>
      <div>{children}</div>
    </div>
  );
}

interface InvoiceSettingsFormProps {
  initial: UserConfig;
  onSave: (changes: Partial<UserConfig>) => Promise<UserConfig>;
  /**
   * "user": My Account. Picks a preferred method among those offered.
   * "admin": someone else's settings. Also chooses which methods are offered.
   */
  mode: "user" | "admin";
  /** Distinguishes this form's animated pills from any other form on the page. */
  idPrefix: string;
  successMessage?: string;
}

/** Shared by My Account (own settings) and the admin detail panel (someone else's). */
export default function InvoiceSettingsForm({
  initial,
  onSave,
  mode,
  idPrefix,
  successMessage = "Invoice settings saved",
}: InvoiceSettingsFormProps) {
  const isAdmin = mode === "admin";
  const [saved, setSaved] = useState(initial);
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);

  const changes = diffConfig(saved, form, isAdmin);
  const dirty = Object.keys(changes).length > 0;
  const offered = sortMethods(form.AVAILABLE_PAYMENT_METHODS);

  function toggleOffered(method: PaymentMethod, on: boolean) {
    setForm((f) => {
      const available = on
        ? sortMethods([...f.AVAILABLE_PAYMENT_METHODS, method])
        : f.AVAILABLE_PAYMENT_METHODS.filter((m) => m !== method);
      if (available.length === 0) return f; // at least one must stay offered
      // Withdrawing the preferred method moves the choice to the first one still offered.
      const preferred = available.includes(f.PREFERRED_PAYMENT_METHOD)
        ? f.PREFERRED_PAYMENT_METHOD
        : sortMethods(available)[0];
      return { ...f, AVAILABLE_PAYMENT_METHODS: available, PREFERRED_PAYMENT_METHOD: preferred };
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!dirty) return;
    setSaving(true);
    try {
      // The response is the truth: the server may have adjusted the preferred method.
      const next = await onSave(changes);
      setSaved(next);
      setForm(next);
      toast.success(successMessage);
    } catch (err) {
      if (!(err instanceof HandledError)) toast.error(getUserMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="divide-y divide-border">
        <SettingRow label="Invoice frequency" hint="How often an invoice is sent">
          <SegmentedControl<InvoiceFrequency>
            ariaLabel="Invoice frequency"
            layoutId={`${idPrefix}-frequency`}
            options={INVOICE_FREQUENCIES.map((f) => ({ value: f, label: f }))}
            value={form.INVOICE_FREQUENCY}
            onChange={(v) => setForm((f) => ({ ...f, INVOICE_FREQUENCY: v }))}
            className="w-full sm:w-auto"
          />
        </SettingRow>

        <SettingRow label="Preferred date" hint="Day of the month">
          <Select
            aria-label="Preferred invoice date"
            value={form.PREFERRED_DATE_FOR_INVOICE}
            onChange={(e) => setForm((f) => ({ ...f, PREFERRED_DATE_FOR_INVOICE: Number(e.target.value) }))}
            containerClassName="sm:max-w-56"
          >
            {DAYS.map((d) => (
              <option key={d} value={d}>
                {ordinal(d)} of the month
              </option>
            ))}
          </Select>
        </SettingRow>

        {isAdmin && (
          <SettingRow label="Offered payment methods" hint="What they can choose from. At least one.">
            <div className="grid gap-2 sm:max-w-sm">
              {PAYMENT_METHODS.map((m) => {
                const checked = offered.includes(m.value);
                return (
                  <CheckRow
                    key={m.value}
                    label={m.label}
                    checked={checked}
                    // The last offered method can't be withdrawn.
                    disabled={checked && offered.length === 1}
                    onChange={(on) => toggleOffered(m.value, on)}
                  />
                );
              })}
            </div>
          </SettingRow>
        )}

        <SettingRow
          label="Payment method"
          hint={
            offered.length === 1
              ? isAdmin
                ? "The only method offered"
                : "The only method offered to you"
              : "Used for invoices"
          }
        >
          {offered.length === 1 ? (
            <p className="py-2 text-sm font-medium text-text-primary">{paymentMethodLabel(offered[0])}</p>
          ) : (
            <div role="radiogroup" aria-label="Payment method" className="-mb-2 sm:max-w-sm">
              <AnimatePresence initial={false}>
                {offered.map((method) => (
                  <motion.div
                    key={method}
                    layout
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={spring.snappy}
                    className="overflow-hidden"
                  >
                    <div className="pb-2">
                      <RadioRow
                      name={`${idPrefix}-payment-method`}
                      label={paymentMethodLabel(method)}
                      checked={form.PREFERRED_PAYMENT_METHOD === method}
                        onSelect={() => setForm((f) => ({ ...f, PREFERRED_PAYMENT_METHOD: method }))}
                      />
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </SettingRow>
      </div>

      <div className="mt-6 flex items-center justify-end gap-2">
        <AnimatePresence initial={false}>
          {dirty && !saving && (
            <motion.div
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              transition={spring.snappy}
            >
              <Button variant="ghost" onClick={() => setForm(saved)}>
                Discard
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
        <Button type="submit" disabled={!dirty} loading={saving}>
          Save Changes
        </Button>
      </div>
    </form>
  );
}
