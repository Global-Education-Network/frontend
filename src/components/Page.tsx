import { motion } from "motion/react";
import { materialize, spring } from "../lib/motion";

const WIDTHS = {
  /** Forms and settings: a readable column. */
  default: "max-w-3xl",
  /** Tables and lists. */
  wide: "max-w-6xl",
};

interface PageProps {
  title: string;
  subtitle?: string;
  /** Right of the title on wide screens, below it on narrow ones (search, primary action). */
  actions?: React.ReactNode;
  width?: keyof typeof WIDTHS;
  children: React.ReactNode;
}

/** Every page in the app shell: same margins, same title, same entrance. */
export default function Page({ title, subtitle, actions, width = "default", children }: PageProps) {
  return (
    <motion.div
      initial={materialize.initial}
      animate={materialize.animate}
      transition={spring.default}
      className={`mx-auto px-4 pb-16 pt-6 sm:px-8 lg:pt-10 ${WIDTHS[width]}`}
    >
      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] text-text-primary sm:text-[30px]">
            {title}
          </h1>
          {subtitle && <p className="mt-1 text-[15px] text-text-secondary text-pretty">{subtitle}</p>}
        </div>
        {actions}
      </header>
      {children}
    </motion.div>
  );
}
