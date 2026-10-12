"use client";

import { useEffect } from "react";
import { onKeyboardAction, type KeyboardAction } from "./keyboard-navigation";

/** Where the browser remembers that the sounds are muted. */
const SOUND_STORAGE_KEY = "persona:sound";

/** The value stored while the sounds are muted. */
const SOUND_MUTED = "muted";

// The choice lives outside React, so that the sounds and every screen's
// control read the same one. It is read from the browser once and kept here
// from then on, which keeps the control working where storage is unavailable.
let choice: boolean | undefined;
const listeners = new Set<() => void>();

/** Calls the listener when the sounds are muted or unmuted, until the function returned is called. */
export function onMuteChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Whether the owner has muted the sounds. */
export function isMuted(): boolean {
  if (choice === undefined) {
    try {
      choice = localStorage.getItem(SOUND_STORAGE_KEY) === SOUND_MUTED;
    } catch {
      choice = false;
    }
  }
  return choice;
}

/** Mutes the sounds or unmutes them, and remembers the choice in the browser. */
export function setMuted(next: boolean) {
  choice = next;
  try {
    if (next) {
      localStorage.setItem(SOUND_STORAGE_KEY, SOUND_MUTED);
    } else {
      localStorage.removeItem(SOUND_STORAGE_KEY);
    }
  } catch {
    // Without storage the choice still holds until the page is reloaded.
  }
  if (next) {
    // Muting with the keyboard is itself a confirm. Closing the output cuts
    // that sound off, along with any other still playing.
    output?.close().catch(() => {});
    output = undefined;
  }
  listeners.forEach((listener) => listener());
}

/** A tone within a sound. Times are in seconds, from the start of the sound. */
type Note = { frequency: number; at: number; length: number };

// Every sound is made here, from oscillators. There are no audio files.
const SOUNDS: Record<KeyboardAction, { wave: OscillatorType; notes: Note[] }> = {
  // A tick.
  move: { wave: "square", notes: [{ frequency: 1320, at: 0, length: 0.04 }] },
  // Two notes rising.
  confirm: {
    wave: "triangle",
    notes: [
      { frequency: 660, at: 0, length: 0.07 },
      { frequency: 990, at: 0.06, length: 0.12 },
    ],
  },
  // Two notes falling.
  back: {
    wave: "triangle",
    notes: [
      { frequency: 520, at: 0, length: 0.07 },
      { frequency: 347, at: 0.06, length: 0.12 },
    ],
  },
};

/** How loud a note is at its peak, out of 1. */
const VOLUME = 0.12;

/** How long a note takes to reach its peak, in seconds, so that it does not click. */
const ATTACK = 0.005;

/** How long a sound may wait for the output to start, in milliseconds, before it is dropped. */
const LATEST_START_MS = 150;

// Made on the first sound rather than up front: a browser will not start one
// before the owner has pressed something.
let output: AudioContext | undefined;

/** Queues the notes of a sound on the output, starting now. */
function schedule(context: AudioContext, action: KeyboardAction) {
  const { wave, notes } = SOUNDS[action];
  for (const { frequency, at, length } of notes) {
    const start = context.currentTime + at;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(VOLUME, start + ATTACK);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + length);
  }
}

function play(action: KeyboardAction) {
  if (isMuted()) return;
  let context: AudioContext;
  try {
    context = output ??= new AudioContext();
  } catch {
    // A browser without sound stays silent.
    return;
  }
  if (context.state === "running") {
    schedule(context, action);
    return;
  }
  // The output starts suspended, and a browser may keep it so until a key it
  // counts as the owner's has been pressed. A sound that would come late is
  // dropped rather than played out of step with its key.
  const asked = performance.now();
  context.resume().then(
    () => {
      if (context !== output || performance.now() - asked >= LATEST_START_MS) return;
      schedule(context, action);
    },
    () => {},
  );
}

/** Mounted once, in the layout: plays a sound for each keyboard action. The mouse is silent. */
export function Sounds() {
  useEffect(() => onKeyboardAction(play), []);
  return null;
}
