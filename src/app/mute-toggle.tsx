"use client";

import { useSyncExternalStore } from "react";
import { isMuted, onMuteChange, setMuted } from "./sounds";

/** The control that mutes the sounds and unmutes them again. */
export function MuteToggle() {
  // The server cannot know the choice, so it draws the sounds as on.
  const muted = useSyncExternalStore(onMuteChange, isMuted, () => false);

  const label = muted ? "Unmute sounds" : "Mute sounds";

  return (
    <button
      type="button"
      onClick={() => setMuted(!muted)}
      aria-label={label}
      title={label}
      className="action px-2 py-1"
    >
      <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-none stroke-current stroke-[3]">
        <path d="M3 9v6h4l5 4V5L7 9z" />
        <path d={muted ? "M16 9l6 6M22 9l-6 6" : "M16 9a4 4 0 0 1 0 6"} />
      </svg>
    </button>
  );
}
