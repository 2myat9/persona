"use client";

import { motion, MotionConfig, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { RankUp, StatGain } from "@/application";
import { STAT_NAMES } from "@/domain/stats";
import { RansomHeading } from "./ransom-heading";
import { Starburst } from "./starburst";
import { accentStyle } from "./stat-colours";

// What a log just did, played back to the owner: musical notes on each stat
// that gained, then a full-screen splash for any rank-up.
//
// Everything here moves by transform and fades by opacity. With reduce-motion
// on, Motion drops the movement and keeps the fades.

const NOTES = ["♪", "♫", "♬"];

/** The most notes one gain sends up, however many points it awards. */
const MAX_NOTES = 5;

const NOTE_SECONDS = 1.1;

/** How long each note waits for the one before it. */
const NOTE_STAGGER_SECONDS = 0.09;

/** How long the splash holds back, so that the notes are seen first. */
const SPLASH_DELAY_MS = 900;

/** How long the splash stays up when no key is pressed. */
const SPLASH_MS = 3600;

/**
 * The notes that rise from a stat's gain when a log awards it points: one a
 * point, shadowed in the stat's colour. They are white on black, so that
 * they show on a slot card of any colour. Place it inside a positioned
 * element.
 */
export function StatNotes({ stat, points }: StatGain) {
  // The screen is kept while the owner is on another one. Remembering that
  // the notes have played stops them playing again on the way back.
  const [played, setPlayed] = useState(false);
  if (played) return null;

  const count = Math.min(points, MAX_NOTES);

  return (
    <MotionConfig reducedMotion="user">
      <span
        aria-hidden
        style={accentStyle(stat)}
        className="pointer-events-none absolute -top-4 left-0 z-20 text-5xl leading-none text-paper [paint-order:stroke_fill] [text-shadow:4px_4px_0_var(--accent)] [-webkit-text-stroke:8px_var(--color-ink)]"
      >
        {Array.from({ length: count }, (_, index) => {
          const delay = index * NOTE_STAGGER_SECONDS;
          return (
            <motion.span
              key={index}
              className="absolute"
              style={{ left: `${index * 0.8}em` }}
              initial={{ opacity: 0, y: 0, rotate: 0, scale: 0.4 }}
              animate={{
                opacity: [0, 1, 1, 0],
                y: index % 2 === 0 ? -110 : -140,
                rotate: index % 2 === 0 ? -18 : 18,
                scale: 1.2,
              }}
              transition={{
                duration: NOTE_SECONDS,
                delay,
                ease: "easeOut",
                opacity: { duration: NOTE_SECONDS, delay, times: [0, 0.15, 0.7, 1] },
              }}
              onAnimationComplete={
                index === count - 1 ? () => setPlayed(true) : undefined
              }
            >
              {NOTES[index % NOTES.length]}
            </motion.span>
          );
        })}
      </span>
    </MotionConfig>
  );
}

/**
 * The full-screen splash for the rank-ups a log caused. It is the one long
 * animation, so any key or a click dismisses it at once. With reduce-motion
 * on it fades in still, and stays until it is dismissed.
 */
export function RankUpSplash({ rankUps }: { rankUps: RankUp[] }) {
  const [stage, setStage] = useState<"waiting" | "showing" | "dismissed">("waiting");
  const reduceMotion = useReducedMotion();
  const splash = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (stage === "dismissed") return;
    if (stage === "waiting") {
      const timer = setTimeout(() => setStage("showing"), SPLASH_DELAY_MS);
      return () => clearTimeout(timer);
    }

    splash.current?.focus();

    function dismiss(event: KeyboardEvent) {
      // The key only skips the splash: it must not also press whatever is
      // under it. A browser shortcut still goes through.
      if (!event.ctrlKey && !event.metaKey && !event.altKey) event.preventDefault();
      event.stopPropagation();
      setStage("dismissed");
    }
    window.addEventListener("keydown", dismiss, true);
    const timer = reduceMotion
      ? undefined
      : setTimeout(() => setStage("dismissed"), SPLASH_MS);

    return () => {
      window.removeEventListener("keydown", dismiss, true);
      clearTimeout(timer);
    };
  }, [stage, reduceMotion]);

  if (stage !== "showing") return null;

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        ref={splash}
        role="dialog"
        aria-modal
        aria-label="Rank up"
        tabIndex={-1}
        onClick={() => setStage("dismissed")}
        style={accentStyle(rankUps[0].stat)}
        className="fixed inset-0 z-50 grid cursor-pointer place-items-center overflow-hidden outline-none"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.15 }}
      >
        {/* A black slab that slams in from the left, leaning like the wipe. */}
        <motion.div
          aria-hidden
          className="absolute inset-y-0 -inset-x-1/4 bg-ink"
          style={{ skewX: -12 }}
          initial={{ x: "-100%" }}
          animate={{ x: "0%" }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        />

        {/* The burst lands, then keeps turning for as long as the splash is up. */}
        <motion.div
          aria-hidden
          className="absolute size-[120vmin] text-(--accent)"
          initial={{ scale: 0, rotate: -120 }}
          animate={{ scale: 1, rotate: 30 }}
          transition={{
            scale: { delay: 0.25, type: "spring", stiffness: 220, damping: 14 },
            rotate: { delay: 0.25, duration: SPLASH_MS / 1000, ease: "linear" },
          }}
        >
          <Starburst className="size-full" />
        </motion.div>

        <div className="relative flex -rotate-6 flex-col items-center gap-6">
          <motion.div
            initial={{ opacity: 0, scale: 4 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5, duration: 0.25, ease: "easeIn" }}
          >
            <RansomHeading as="h2" text="Rank up!" className="text-9xl" />
          </motion.div>

          {rankUps.map(({ stat, rank, rankName }, index) => (
            <motion.div
              key={stat}
              style={accentStyle(stat)}
              className="flex flex-col items-center"
              initial={{ opacity: 0, x: "60vw" }}
              animate={{ opacity: 1, x: "0vw" }}
              transition={{ delay: 0.9 + index * 0.3, duration: 0.3, ease: "easeOut" }}
            >
              <p className="-skew-x-12 border-4 border-ink bg-paper px-5 font-display text-4xl text-ink uppercase">
                {STAT_NAMES[stat]} · rank {rank}
              </p>
              <p className="-mt-1 -skew-x-12 border-4 border-paper bg-ink px-8 font-display text-9xl leading-tight text-(--accent) uppercase shadow-[12px_12px_0_var(--color-crimson)]">
                {rankName}
              </p>
            </motion.div>
          ))}
        </div>

        <p className="absolute right-10 bottom-8 -skew-x-12 border-2 border-paper bg-ink px-4 font-display tracking-wide text-paper uppercase">
          Press any key
        </p>
      </motion.div>
    </MotionConfig>
  );
}

/**
 * Takes the log notice out of the address bar once the screen has it, so
 * that reloading or coming back does not play the log again. The screen is
 * left as it is.
 */
export function ForgetLogNotice({ href }: { href: string }) {
  useEffect(() => {
    window.history.replaceState(null, "", href);
  }, [href]);

  return null;
}
