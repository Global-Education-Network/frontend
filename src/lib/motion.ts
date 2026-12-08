import type { Transition } from "motion/react";

/**
 * Spring presets, after Apple's damping ratio + response.
 * Default UI is critically damped (no overshoot); bounce only follows a gesture with momentum.
 */
export const spring = {
  /** Repositioning, page content, state changes. damping 1.0, response 0.4 */
  default: { type: "spring", bounce: 0, duration: 0.4 },
  /** Small controls: segmented pills, toggles. damping 1.0, response 0.3 */
  snappy: { type: "spring", bounce: 0, duration: 0.3 },
  /** Sheets and panels released after a drag. damping ~0.8, response 0.3 */
  sheet: { type: "spring", bounce: 0.15, duration: 0.35 },
} satisfies Record<string, Transition>;

/** Content that arrives in place: rises slightly and comes into focus. */
export const materialize = {
  initial: { opacity: 0, y: 8, filter: "blur(4px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: -8, filter: "blur(4px)" },
};

/**
 * Where a flick will come to rest, using Apple's exponential-decay projection.
 * `velocity` in px/s; returns a distance in px.
 */
export function project(velocity: number, decelerationRate = 0.998): number {
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}
