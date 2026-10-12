"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { boxNearest, boxTowards, type Box, type Direction } from "./selection";

// The one keyboard handler every screen shares. The selection is the
// browser's focus, so the mouse and the Tab key move it too, and Enter
// confirms it the way the browser always has. Screens say what they need
// with marks on their elements rather than handle keys themselves:
//
//   data-nav-start   takes the selection when its screen or panel opens
//   data-nav-panel   something open over the screen, such as the picker: it
//                    takes the selection and keeps the arrows to itself
//   data-nav-back    what Esc presses: "panel" closes the open panel, and
//                    "screen" leaves for the screen before
//   data-nav-menu    the menu, where Esc lands from a screen. Up and down
//                    stay on their side of its edge, and left and right
//                    cross it

/** What a key press did. A move or a back that went nowhere is not one. */
export type KeyboardAction = "move" | "confirm" | "back";

const listeners = new Set<(action: KeyboardAction) => void>();

/** Calls the listener on each keyboard action, until the function returned is called. */
export function onKeyboardAction(listener: (action: KeyboardAction) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit(action: KeyboardAction) {
  listeners.forEach((listener) => listener(action));
}

const ARROWS: Record<string, Direction> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};

const SELECTABLE =
  'a[href], button:not(:disabled), input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled)';

/** The menu item for the screen being shown. */
const MENU_ITEM = '[data-nav-menu] [aria-current="page"]';

/** Fields that use the arrow keys themselves. */
const USES_ARROWS = "input, select, textarea, [contenteditable]";

// A screen the owner has left is kept, hidden, so everything here looks only
// at what is showing.
function showing(selector: string, within: ParentNode = document): HTMLElement[] {
  return [...within.querySelectorAll<HTMLElement>(selector)].filter((element) =>
    element.checkVisibility(),
  );
}

/** Where an element sits on the page, however far the page is scrolled. */
function boxOf(element: HTMLElement): Box {
  const { left, top, right, bottom } = element.getBoundingClientRect();
  return {
    left: left + scrollX,
    top: top + scrollY,
    right: right + scrollX,
    bottom: bottom + scrollY,
  };
}

/** The selected element, or null when the selection has been lost. */
function currentSelection(): HTMLElement | null {
  const active = document.activeElement;
  return active instanceof HTMLElement && active !== document.body && active.checkVisibility()
    ? active
    : null;
}

function openPanel(): HTMLElement | null {
  return showing("[data-nav-panel]").at(-1) ?? null;
}

/** Mounted once, in the layout: listens for the keys and keeps a selection on screen. */
export function KeyboardNavigation() {
  const pathname = usePathname();

  useEffect(() => {
    // Where the selection last was on the screen itself, for finding the way
    // back once a panel closes or the selected element is redrawn.
    let lastPlace: Box | null = null;
    // A screen's content can arrive after the screen does. Until the owner
    // moves the selection, it is still owed to the screen's start.
    let awaitingStart = true;
    // The panel that last took the selection. It takes it once, on opening,
    // so that the mouse and the Tab key can still leave it.
    let enteredPanel: HTMLElement | null = null;

    function select(element: HTMLElement | undefined): boolean {
      if (!element) return false;
      element.focus();
      return true;
    }

    /** Puts the selection where it belongs when it is lost or a panel opens. */
    function settle() {
      const selected = currentSelection();
      const panel = openPanel();

      if (panel && panel === enteredPanel && selected) return;
      enteredPanel = panel;
      if (panel) {
        if (selected && panel.contains(selected)) return;
        select(showing("[data-nav-start]", panel)[0] ?? showing(SELECTABLE, panel)[0]);
        return;
      }

      if (awaitingStart) {
        const [start] = showing("[data-nav-start]");
        if (start) {
          awaitingStart = false;
          select(start);
          return;
        }
      }
      if (selected) return;

      if (lastPlace) {
        const candidates = showing(SELECTABLE);
        const nearest = boxNearest(lastPlace, candidates.map(boxOf));
        if (nearest !== null) select(candidates[nearest]);
        return;
      }
      select(
        showing("[data-nav-start]")[0] ??
          showing(MENU_ITEM)[0],
      );
    }

    function move(direction: Direction): boolean {
      const selected = currentSelection();
      if (!selected) {
        settle();
        return currentSelection() !== null;
      }
      const inMenu = selected.closest("[data-nav-menu]") !== null;
      const vertical = direction === "up" || direction === "down";
      const from = boxOf(selected);
      const candidates = showing(SELECTABLE, openPanel() ?? document).filter((candidate) => {
        if (candidate === selected) return false;
        const candidateInMenu = candidate.closest("[data-nav-menu]") !== null;
        // The menu is a stack: up and down run through it, and left and
        // right step off it. The controls at its top sit side by side,
        // though, so left and right first run along a row like theirs.
        if (vertical) return candidateInMenu === inMenu;
        if (!(inMenu && candidateInMenu)) return true;
        const { top, bottom } = boxOf(candidate);
        const middle = (top + bottom) / 2;
        return middle > from.top && middle < from.bottom;
      });
      const next = boxTowards(from, candidates.map(boxOf), direction);
      return next !== null && select(candidates[next]);
    }

    /** Backs out one level: out of a panel, then off the screen, then to the menu. */
    function back(): boolean {
      const [close] = showing('[data-nav-back="panel"]');
      const [leave] = showing('[data-nav-back="screen"]');
      if (close ?? leave) {
        (close ?? leave).click();
        return true;
      }
      const [menuItem] = showing(MENU_ITEM);
      if (!menuItem || currentSelection()?.closest("[data-nav-menu]")) return false;
      return select(menuItem);
    }

    function onKeyDown(event: KeyboardEvent) {
      // A key that is composing text belongs to the text.
      if (event.defaultPrevented || event.isComposing) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      awaitingStart = false;
      const target = event.target instanceof Element ? event.target : null;

      const direction = ARROWS[event.key];
      if (direction) {
        if (target?.closest(USES_ARROWS)) return;
        // An arrow that moves nothing is left to scroll the page.
        if (move(direction)) {
          event.preventDefault();
          emit("move");
        }
      } else if (event.key === "Escape") {
        if (back()) {
          event.preventDefault();
          emit("back");
        }
      } else if (event.key === "Enter" && target?.closest("a[href], button")) {
        // A held Enter confirms once. Otherwise the one that opens the picker
        // would go on to log the activity the selection lands on.
        if (event.repeat) event.preventDefault();
        // The browser does the confirming. This only reports it.
        else emit("confirm");
      }
    }

    function onFocusIn(event: FocusEvent) {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.matches(SELECTABLE) &&
        !target.closest("[data-nav-panel]")
      ) {
        lastPlace = boxOf(target);
      }
    }

    function onPointerDown() {
      awaitingStart = false;
    }

    const observer = new MutationObserver(settle);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("focusin", onFocusIn);
    window.addEventListener("pointerdown", onPointerDown);
    settle();

    return () => {
      observer.disconnect();
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("focusin", onFocusIn);
      window.removeEventListener("pointerdown", onPointerDown);
    };
    // Each screen starts afresh: its start takes the selection.
  }, [pathname]);

  return null;
}
