import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, type PanInfo } from "motion/react";
import { Menu, ShieldCheck, UserRound, X } from "lucide-react";
import { useCurrentUser } from "../context/CurrentUser";
import { NAVIGATION, modeOf, pageFor, type Mode } from "../lib/navigation";
import { project, spring } from "../lib/motion";
import { useEscape, useScrollLock } from "../lib/overlay";
import { BrandMark, BrandName } from "./Brand";
import AccountMenu from "./AccountMenu";
import { SegmentedControl } from "./ui";

/** Admins only: which side of the app the sidebar shows. */
function ModeSwitch({ onSwitch }: { onSwitch?: () => void }) {
  const navigate = useNavigate();
  const mode = modeOf(useLocation().pathname);

  return (
    <div className="px-3 pb-2 pt-1">
      <p aria-hidden className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider text-text-placeholder">
        View as
      </p>
      <SegmentedControl<Mode>
        semantics="radio"
        ariaLabel="View as"
        layoutId="mode-switch-pill"
        className="flex w-full"
        value={mode}
        onChange={(next) => {
          if (next === mode) return;
          navigate(pageFor(next));
          onSwitch?.();
        }}
        options={[
          { value: "user", label: <><UserRound className="h-3.5 w-3.5" />User</> },
          { value: "admin", label: <><ShieldCheck className="h-3.5 w-3.5" />Admin</> },
        ]}
      />
    </div>
  );
}

// The page list slides toward the side of the switch that was picked: Admin is to the right.
const listVariants = {
  enter: (dir: number) => ({ opacity: 0, x: 16 * dir }),
  center: { opacity: 1, x: 0 },
  exit: (dir: number) => ({ opacity: 0, x: -16 * dir }),
};

function PageList({ onNavigate }: { onNavigate?: () => void }) {
  const mode = modeOf(useLocation().pathname);
  const dir = mode === "admin" ? 1 : -1;

  return (
    <div className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-2">
      <AnimatePresence mode="popLayout" initial={false} custom={dir}>
        <motion.nav
          key={mode}
          aria-label={mode === "admin" ? "Admin pages" : "Pages"}
          custom={dir}
          variants={listVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={spring.snappy}
          className="space-y-5"
        >
          {NAVIGATION[mode].map((section) => (
            <div key={section.title}>
              <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-text-placeholder">
                {section.title}
              </p>
              <ul className="space-y-0.5">
                {section.items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 " +
                        (isActive ? "text-text-primary" : "text-text-secondary hover:bg-fill/[0.04] hover:text-text-primary")
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <motion.span
                              layoutId={`nav-active-${mode}`}
                              transition={spring.snappy}
                              className="absolute inset-0 rounded-lg bg-bg-surface shadow-card ring-1 ring-border/70 dark:bg-fill/[0.07] dark:ring-0"
                            />
                          )}
                          <item.icon
                            className={`relative h-[18px] w-[18px] flex-shrink-0 ${isActive ? "text-accent-light" : ""}`}
                          />
                          <span className="relative truncate">{item.label}</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </motion.nav>
      </AnimatePresence>
    </div>
  );
}

function UserFooter() {
  return (
    <div className="border-t border-border p-3">
      <AccountMenu />
    </div>
  );
}

/** Brand, mode switch (admins), pages, then who you are. Shared by the desktop column and the mobile drawer. */
function SidebarContent({ onNavigate, header }: { onNavigate?: () => void; header?: React.ReactNode }) {
  const { user } = useCurrentUser();

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 flex-shrink-0 items-center gap-2.5 px-5">
        <BrandMark />
        <BrandName className="min-w-0 flex-1 text-[15px]" />
        {header}
      </div>
      {user?.role === "admin" && <ModeSwitch onSwitch={onNavigate} />}
      <PageList onNavigate={onNavigate} />
      <UserFooter />
    </div>
  );
}

/** Desktop: a fixed column on the left. */
export function SidebarColumn() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 w-64 border-r border-border bg-bg-sidebar">
      <SidebarContent />
    </aside>
  );
}

/** Mobile: the bar that opens the drawer. */
export function MobileTopBar({ menuOpen, onOpenMenu }: { menuOpen: boolean; onOpenMenu: () => void }) {
  return (
    <header className="material-bar sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border px-3">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="Open menu"
        aria-expanded={menuOpen}
        className="flex h-10 w-10 items-center justify-center rounded-xl text-text-secondary transition-colors hover:bg-fill/5 hover:text-text-primary active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 cursor-pointer"
      >
        <Menu className="h-5 w-5" />
      </button>
      <div className="flex min-w-0 items-center gap-2">
        <BrandMark size="sm" />
        <span className="truncate font-semibold tracking-tight text-text-primary">GEN</span>
      </div>
    </header>
  );
}

/** Mobile: the sidebar as a drawer from the left. Drag or flick it back to close. */
export function SidebarDrawer({ onClose }: { onClose: () => void }) {
  useScrollLock();
  useEscape(onClose);
  const panelRef = useRef<HTMLElement>(null);

  // Focus moves into the drawer, and back to the menu button when it closes.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    return () => opener?.focus();
  }, []);

  function handleDragEnd(_: PointerEvent, info: PanInfo) {
    const width = panelRef.current?.offsetWidth ?? 288;
    // Where the flick would come to rest decides close vs. stay, not where the finger let go.
    if (-(info.offset.x + project(info.velocity.x)) > width * 0.5) onClose();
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
      <motion.aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        tabIndex={-1}
        initial={{ x: "-100%" }}
        animate={{ x: 0 }}
        exit={{ x: "-100%" }}
        transition={spring.default}
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: 1, right: 0.04 }}
        dragTransition={{ bounceStiffness: 500, bounceDamping: 40 }}
        onDragEnd={handleDragEnd}
        style={{ touchAction: "pan-y" }}
        className="absolute inset-y-0 left-0 w-72 max-w-[85vw] border-r border-border bg-bg-sidebar shadow-2xl shadow-black/15 outline-none dark:shadow-black/60"
      >
        <SidebarContent
          onNavigate={onClose}
          header={
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="-mr-2 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-fill/10 hover:text-text-primary active:scale-95 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          }
        />
      </motion.aside>
    </div>,
    document.body
  );
}
