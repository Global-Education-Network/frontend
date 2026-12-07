import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { spring } from "../lib/motion";
import { useEscape } from "../lib/overlay";
import { Button } from "./ui";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  /** "danger": the confirm button is red, for actions that lock someone out. */
  tone?: "default" | "danger";
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog(props: ConfirmDialogProps) {
  return createPortal(
    <AnimatePresence>{props.open && <ConfirmDialogContent {...props} />}</AnimatePresence>,
    document.body
  );
}

function ConfirmDialogContent({ title, description, confirmLabel, tone = "default", onConfirm, onCancel }: ConfirmDialogProps) {
  useEscape(onCancel, true);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  // A destructive confirm starts on Cancel, so a stray Enter doesn't lock someone out.
  useEffect(() => (tone === "danger" ? cancelRef : confirmRef).current?.focus(), [tone]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-5">
      <motion.div
        className="absolute inset-0 bg-scrim"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={spring.snappy}
        onClick={onCancel}
      />
      <motion.div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={spring.snappy}
        className="material-panel relative w-full max-w-sm rounded-2xl border border-fill/10 p-6 shadow-2xl shadow-black/15 dark:shadow-black/60"
      >
        <h2 id="confirm-title" className="text-lg font-semibold tracking-tight text-text-primary">
          {title}
        </h2>
        <div className="mt-2 text-sm text-text-secondary text-pretty">{description}</div>
        <div className="mt-6 flex justify-end gap-2">
          <Button ref={cancelRef} variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button ref={confirmRef} size="sm" variant={tone === "danger" ? "destructive" : "primary"} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
