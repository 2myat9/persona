const SPIKES = 12;

// The spikes are uneven, so that the burst looks torn rather than drawn.
const OUTLINE = Array.from({ length: SPIKES * 2 }, (_, corner) => {
  const angle = (corner / (SPIKES * 2)) * 2 * Math.PI;
  const radius = corner % 2 === 0 ? 50 - ((corner * 7) % 5) * 3 : 26 + ((corner * 5) % 4) * 2;
  return `${(50 + radius * Math.cos(angle)).toFixed(1)},${(50 + radius * Math.sin(angle)).toFixed(1)}`;
}).join(" ");

/** A jagged star burst in the current text colour, as decoration. */
export function Starburst({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={className}>
      <polygon points={OUTLINE} fill="currentColor" />
    </svg>
  );
}
