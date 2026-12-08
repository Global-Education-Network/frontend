import { useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Info, Loader2 } from "lucide-react";
import { spring } from "../lib/motion";

function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

// ---------------------------------------------------------------------------
// Button
// ---------------------------------------------------------------------------

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "destructive";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] hover:bg-accent-hover hover:shadow-lg hover:shadow-accent/20",
  secondary: "border border-border bg-bg-surface text-text-primary shadow-card hover:bg-bg-hover",
  ghost: "text-text-secondary hover:text-text-primary hover:bg-fill/5",
  /** Tinted: a destructive action offered on a page. */
  danger: "bg-status-error/10 text-status-error hover:bg-status-error/15",
  /** Solid: confirming a destructive action. */
  destructive:
    "bg-status-error text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] hover:bg-status-error/90 focus-visible:ring-status-error/30",
};

interface ButtonProps extends React.ComponentProps<"button"> {
  variant?: ButtonVariant;
  loading?: boolean;
  size?: "md" | "sm";
  fullWidth?: boolean;
}

export function Button({
  variant = "primary",
  loading = false,
  size = "md",
  fullWidth = false,
  disabled,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(
        "relative inline-flex items-center justify-center gap-2 font-medium select-none cursor-pointer",
        "transition-[transform,background-color,box-shadow,color] duration-150 ease-out",
        // Feedback on press, not on release.
        "active:scale-[0.97] disabled:active:scale-100",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/30",
        size === "md" ? "rounded-xl py-3 px-6 text-base" : "rounded-lg py-2 px-3.5 text-sm",
        fullWidth && "w-full",
        BUTTON_VARIANTS[variant],
        className
      )}
      {...props}
    >
      {/* Keep the label in the layout while loading so the button never changes size. */}
      <span className={cx("inline-flex items-center gap-2", loading && "invisible")}>{children}</span>
      {loading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin" aria-label="Loading" />
        </span>
      )}
    </button>
  );
}

export function TextLink({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cx(
        "text-sm text-accent-light hover:text-text-primary transition-colors duration-200 cursor-pointer",
        "rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
        className
      )}
      {...props}
    />
  );
}

// ---------------------------------------------------------------------------
// Form fields
// ---------------------------------------------------------------------------

const INPUT_BASE = cx(
  "w-full rounded-xl border bg-bg-surface py-3 px-4 text-base text-text-primary",
  "placeholder:text-text-placeholder",
  "transition-[border-color,box-shadow,background-color] duration-200",
  "focus:outline-none focus:ring-4",
  "disabled:opacity-60 disabled:cursor-not-allowed",
  "read-only:text-text-secondary"
);

function inputState(error?: string | null) {
  return error
    ? "border-status-error/70 focus:border-status-error focus:ring-status-error/15"
    : "border-border hover:border-fill/20 focus:border-border-focus focus:ring-accent/15";
}

interface FieldShellProps {
  id: string;
  label?: string;
  hint?: string;
  error?: string | null;
  children: React.ReactNode;
  className?: string;
}

function FieldShell({ id, label, hint, error, children, className }: FieldShellProps) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-2 block text-sm font-medium text-text-primary">
          {label}
        </label>
      )}
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-text-placeholder">{hint}</p>}
      <Reveal show={!!error}>
        <p id={`${id}-error`} className="flex items-center gap-1.5 pt-1.5 text-sm text-status-error">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          <span>{error}</span>
        </p>
      </Reveal>
    </div>
  );
}

interface TextFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string | null;
  containerClassName?: string;
}

export function TextField({ label, hint, error, containerClassName, className, id, ...props }: TextFieldProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <FieldShell id={fieldId} label={label} hint={hint} error={error} className={containerClassName}>
      <input
        id={fieldId}
        aria-invalid={!!error || undefined}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        className={cx(INPUT_BASE, inputState(error), className)}
        {...props}
      />
    </FieldShell>
  );
}

export function PasswordField({ label, hint, error, containerClassName, id, ...props }: TextFieldProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const [visible, setVisible] = useState(false);
  return (
    <FieldShell id={fieldId} label={label} hint={hint} error={error} className={containerClassName}>
      <div className="relative">
        <input
          id={fieldId}
          type={visible ? "text" : "password"}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? `${fieldId}-error` : undefined}
          className={cx(INPUT_BASE, inputState(error), "pr-12")}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-text-placeholder hover:text-text-primary transition-colors cursor-pointer"
        >
          {visible ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
        </button>
      </div>
    </FieldShell>
  );
}

interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string | null;
  containerClassName?: string;
}

export function TextArea({ label, error, containerClassName, className, id, ...props }: TextAreaProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <FieldShell id={fieldId} label={label} error={error} className={containerClassName}>
      <textarea
        id={fieldId}
        aria-invalid={!!error || undefined}
        className={cx(INPUT_BASE, inputState(error), "min-h-24 resize-y", className)}
        {...props}
      />
    </FieldShell>
  );
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string | null;
  containerClassName?: string;
}

export function Select({ label, error, containerClassName, className, id, children, ...props }: SelectProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <FieldShell id={fieldId} label={label} error={error} className={containerClassName}>
      <div className="relative">
        <select
          id={fieldId}
          className={cx(INPUT_BASE, inputState(error), "appearance-none pr-10 cursor-pointer", className)}
          {...props}
        >
          {children}
        </select>
        <svg
          aria-hidden
          viewBox="0 0 20 20"
          className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary"
        >
          <path d="M6 8l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </FieldShell>
  );
}

// ---------------------------------------------------------------------------
// Toggle + checkbox
// ---------------------------------------------------------------------------

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}

export function Switch({ checked, onChange, label, description, disabled }: SwitchProps) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <label htmlFor={id} className="text-sm font-medium text-text-primary cursor-pointer">
          {label}
        </label>
        {description && <p className="text-sm text-text-secondary">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cx(
          "relative inline-flex h-7 w-12 flex-shrink-0 items-center rounded-full p-0.5 cursor-pointer",
          "transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed",
          "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/30",
          checked ? "bg-accent justify-end" : "bg-fill/15 justify-start"
        )}
      >
        <motion.span layout transition={spring.snappy} className="h-6 w-6 rounded-full bg-white shadow-md" />
      </button>
    </div>
  );
}

interface CheckRowProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}

export function CheckRow({ checked, onChange, label, disabled }: CheckRowProps) {
  return (
    <label
      className={cx(
        "flex items-center gap-3 rounded-xl border px-4 py-3 cursor-pointer select-none",
        "transition-[border-color,background-color] duration-200",
        checked ? "border-accent/50 bg-accent/[0.07]" : "border-border hover:bg-fill/[0.03]",
        disabled && "opacity-60 cursor-not-allowed"
      )}
    >
      <input
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span
        aria-hidden
        className={cx(
          "flex h-5 w-5 items-center justify-center rounded-md border transition-colors duration-150",
          "peer-focus-visible:ring-4 peer-focus-visible:ring-accent/30",
          checked ? "border-accent bg-accent" : "border-fill/20"
        )}
      >
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-white">
          <motion.path
            d="M3.5 8.5l3 3 6-7"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
            transition={spring.snappy}
          />
        </svg>
      </span>
      <span className="text-sm text-text-primary">{label}</span>
    </label>
  );
}

interface RadioRowProps {
  name: string;
  checked: boolean;
  onSelect: () => void;
  label: string;
  disabled?: boolean;
}

export function RadioRow({ name, checked, onSelect, label, disabled }: RadioRowProps) {
  return (
    <label
      className={cx(
        "flex items-center gap-3 rounded-xl border px-4 py-3 cursor-pointer select-none",
        "transition-[border-color,background-color] duration-200",
        checked ? "border-accent/50 bg-accent/[0.07]" : "border-border hover:bg-fill/[0.03]",
        disabled && "opacity-60 cursor-not-allowed"
      )}
    >
      <input
        type="radio"
        name={name}
        className="peer sr-only"
        checked={checked}
        disabled={disabled}
        onChange={onSelect}
      />
      <span
        aria-hidden
        className={cx(
          "flex h-5 w-5 items-center justify-center rounded-full border transition-colors duration-150",
          "peer-focus-visible:ring-4 peer-focus-visible:ring-accent/30",
          checked ? "border-accent" : "border-fill/20"
        )}
      >
        <motion.span
          className="h-2.5 w-2.5 rounded-full bg-accent"
          initial={false}
          animate={{ scale: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
          transition={spring.snappy}
        />
      </span>
      <span className="text-sm text-text-primary">{label}</span>
    </label>
  );
}

// ---------------------------------------------------------------------------
// Segmented control — the selected pill glides between options
// ---------------------------------------------------------------------------

interface SegmentedOption<T extends string> {
  value: T;
  label: React.ReactNode;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Unique per control on the page, so pills don't fly between controls. */
  layoutId: string;
  ariaLabel: string;
  className?: string;
  /** "tabs" switches the content below; "radio" picks a value. */
  semantics?: "tabs" | "radio";
}

/** Apple-style: a recessed track with a raised pill that glides to the selection. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  ariaLabel,
  className,
  semantics = "tabs",
}: SegmentedControlProps<T>) {
  const tabs = semantics === "tabs";
  return (
    <div
      role={tabs ? "tablist" : "radiogroup"}
      aria-label={ariaLabel}
      className={cx("inline-flex rounded-[10px] bg-fill/[0.06] p-0.5", className)}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role={tabs ? "tab" : "radio"}
            aria-selected={tabs ? selected : undefined}
            aria-checked={tabs ? undefined : selected}
            onClick={() => onChange(opt.value)}
            className={cx(
              "relative flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium cursor-pointer",
              "transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
              selected ? "text-text-primary" : "text-text-secondary hover:text-text-primary"
            )}
          >
            {selected && (
              <motion.span
                layoutId={layoutId}
                transition={spring.snappy}
                className="absolute inset-0 rounded-lg bg-pill shadow-[0_1px_2px_rgb(0_0_0/0.12),0_0_0_0.5px_rgb(0_0_0/0.04)]"
              />
            )}
            <span className="relative inline-flex items-center gap-1.5">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Feedback
// ---------------------------------------------------------------------------

/** Animates height so content below slides instead of jumping. */
export function Reveal({ show, children }: { show: boolean; children: React.ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={spring.snappy}
          className="overflow-hidden"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const MESSAGE_TONES = {
  error: { icon: AlertCircle, className: "border-status-error/25 bg-status-error/[0.08] text-status-error" },
  success: { icon: CheckCircle2, className: "border-status-success/25 bg-status-success/[0.08] text-status-success" },
  info: { icon: Info, className: "border-accent/25 bg-accent/[0.08] text-accent-light" },
};

export function Message({
  tone,
  children,
  className,
}: {
  tone: keyof typeof MESSAGE_TONES;
  children: React.ReactNode;
  className?: string;
}) {
  const { icon: Icon, className: toneClass } = MESSAGE_TONES[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cx("flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm", toneClass, className)}
    >
      <Icon className="mt-px h-4 w-4 flex-shrink-0" />
      <div className="min-w-0 text-pretty">{children}</div>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("rounded-lg bg-fill/[0.07] motion-safe:animate-pulse", className)} />;
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <section className={cx("rounded-2xl border border-border bg-bg-surface p-6 shadow-card", className)}>{children}</section>
  );
}
