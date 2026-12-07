import { motion } from "motion/react";
import { Moon, Sun } from "lucide-react";
import { spring } from "../lib/motion";

/**
 * The sun/moon track: the knob slides under the active one. Visual only;
 * the menu row around it is the control (role="menuitemcheckbox").
 */
export function ThemeSwitchTrack({ dark }: { dark: boolean }) {
  return (
    <span aria-hidden className="relative inline-flex h-7 w-[3.25rem] flex-shrink-0 items-center rounded-full bg-fill/[0.08] p-0.5">
      <motion.span
        initial={false}
        animate={{ x: dark ? 24 : 0 }}
        transition={spring.snappy}
        className="absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-pill shadow-[0_1px_3px_rgb(0_0_0/0.18)]"
      />
      <span className="relative flex h-6 w-6 items-center justify-center">
        <Sun className={`h-3.5 w-3.5 transition-colors duration-200 ${dark ? "text-text-placeholder" : "text-amber-500"}`} />
      </span>
      <span className="relative flex h-6 w-6 items-center justify-center">
        <Moon className={`h-3.5 w-3.5 transition-colors duration-200 ${dark ? "text-accent-light" : "text-text-placeholder"}`} />
      </span>
    </span>
  );
}
