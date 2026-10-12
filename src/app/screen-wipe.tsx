"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { usePathname } from "next/navigation";

/** How long the wipe between screens lasts. Short, so that daily logging stays fast. */
const WIPE_SECONDS = 0.36;

/**
 * The slanted wipe between screens: a black slab that covers the new screen
 * as it arrives and sweeps off to the right. It lives in the layout, so that
 * it outlasts the screens it wipes between, and plays whenever the path
 * changes. Opening the picker or changing the month keeps the path, so those
 * stay instant.
 */
export function ScreenWipe() {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {/* Nothing wipes on the first screen: it has nothing to wipe away. */}
      <AnimatePresence initial={false}>
        {/* Wider than the viewport, so that the slant never uncovers a corner. */}
        <motion.div
          key={pathname}
          className="absolute inset-y-0 -left-1/4 w-[150%] border-l-[3rem] border-paper bg-ink"
          style={{ skewX: -12 }}
          // With reduce-motion on, the slab starts where it ends: off screen.
          initial={reduceMotion ? false : { x: "0%" }}
          animate={{ x: "110%" }}
          transition={{ duration: WIPE_SECONDS, ease: "easeIn" }}
        />
      </AnimatePresence>
    </div>
  );
}
