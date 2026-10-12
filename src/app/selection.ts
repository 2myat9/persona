/** Where something sits on the page. An element's bounding rectangle fits. */
export type Box = { left: number; top: number; right: number; bottom: number };

/** The way an arrow key points. */
export type Direction = "up" | "down" | "left" | "right";

/**
 * How much dearer a step sideways is than a step the way the arrow points, so
 * that something in the same row or column wins over something nearer but
 * off to one side.
 */
const SIDEWAYS_COST = 3;

type Axis = { start: "left" | "top"; end: "right" | "bottom" };

const ACROSS: Axis = { start: "left", end: "right" };
const DOWN: Axis = { start: "top", end: "bottom" };

function centre(box: Box, { start, end }: Axis): number {
  return (box[start] + box[end]) / 2;
}

/** The space between two boxes along an axis: none where they overlap. */
function gap(a: Box, b: Box, { start, end }: Axis): number {
  return Math.max(0, a[start] - b[end], b[start] - a[end]);
}

function nearest(boxes: Box[], cost: (box: Box) => number | null): number | null {
  let best: { index: number; cost: number } | null = null;
  boxes.forEach((box, index) => {
    const boxCost = cost(box);
    if (boxCost !== null && (best === null || boxCost < best.cost)) {
      best = { index, cost: boxCost };
    }
  });
  return (best as { index: number } | null)?.index ?? null;
}

/**
 * Which of the boxes an arrow moves the selection to from where it is: the
 * nearest one lying that way, favouring those in line with it. Gives the
 * box's index, or null when nothing lies that way.
 */
export function boxTowards(from: Box, boxes: Box[], direction: Direction): number | null {
  const [along, sideways] =
    direction === "left" || direction === "right" ? [ACROSS, DOWN] : [DOWN, ACROSS];
  const forwards = direction === "right" || direction === "down";

  return nearest(boxes, (box) => {
    // A box lies that way when its centre is past the edge of where the
    // selection is. Its own edge need not be, so leaning boxes that overlap
    // still count, while boxes side by side in a row are not above or below
    // each other for sitting a little higher or lower.
    const past = forwards
      ? centre(box, along) - from[along.end]
      : from[along.start] - centre(box, along);
    if (past <= 0) return null;
    return (
      Math.abs(centre(box, along) - centre(from, along)) +
      SIDEWAYS_COST * gap(from, box, sideways) +
      // Among boxes equally in line, the one most squarely ahead.
      Math.abs(centre(box, sideways) - centre(from, sideways)) / 1000
    );
  });
}

/** Which of the boxes sits nearest a place. Gives its index, or null when there are none. */
export function boxNearest(place: Box, boxes: Box[]): number | null {
  return nearest(boxes, (box) =>
    Math.hypot(
      centre(box, ACROSS) - centre(place, ACROSS),
      centre(box, DOWN) - centre(place, DOWN),
    ),
  );
}
