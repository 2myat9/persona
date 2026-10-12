"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import { MENU_COLLAPSED, MENU_STORAGE_KEY } from "./menu-state";

// The choice lives outside React, so that every screen's menu reads the same
// one. It is read from the browser once and kept here from then on, which
// keeps the control working where storage is unavailable.
let choice: boolean | undefined;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function isCollapsed(): boolean {
  if (choice === undefined) {
    try {
      choice = localStorage.getItem(MENU_STORAGE_KEY) === MENU_COLLAPSED;
    } catch {
      choice = false;
    }
  }
  return choice;
}

function setCollapsed(next: boolean) {
  choice = next;
  try {
    if (next) {
      localStorage.setItem(MENU_STORAGE_KEY, MENU_COLLAPSED);
    } else {
      localStorage.removeItem(MENU_STORAGE_KEY);
    }
  } catch {
    // Without storage the choice still holds until the page is reloaded.
  }
  listeners.forEach((listener) => listener());
}

/** The control that collapses the menu and expands it again. */
export function MenuToggle() {
  // The server cannot know the choice, so it draws the menu expanded.
  const collapsed = useSyncExternalStore(subscribe, isCollapsed, () => false);

  // The mark on the root element is what the styles go by. The script in the
  // layout sets it before the first paint, and this keeps it in step with the
  // choice afterwards, including when React resets the root's attributes. It
  // goes by the choice itself: while hydrating, `collapsed` is still the
  // server's guess, and going by that would take the script's mark off again.
  useLayoutEffect(() => {
    if (isCollapsed()) {
      document.documentElement.dataset.menu = MENU_COLLAPSED;
    } else {
      delete document.documentElement.dataset.menu;
    }
  }, [collapsed]);

  const label = collapsed ? "Expand menu" : "Collapse menu";

  return (
    <button
      type="button"
      onClick={() => setCollapsed(!collapsed)}
      aria-label={label}
      title={label}
      className="action px-2 py-1"
    >
      {/* Turned by the mark rather than the state, so that it never points the wrong way. */}
      <svg
        viewBox="0 0 24 24"
        aria-hidden
        className="size-6 fill-none stroke-current stroke-[3] menu-collapsed:rotate-180"
      >
        <path d="M11 5l-7 7 7 7M20 5l-7 7 7 7" />
      </svg>
    </button>
  );
}
