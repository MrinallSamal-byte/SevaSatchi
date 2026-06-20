/**
 * Simplified Ashoka Chakra — the 24-spoke navy wheel of the Indian national flag.
 * Used as the institutional emblem in the portal masthead. Rendered as SVG
 * (not an emoji) for a dignified, official appearance.
 */
export function AshokaChakra({
  className = "",
  size = 40,
}: {
  className?: string;
  size?: number;
}) {
  const spokes = Array.from({ length: 24 }, (_, i) => i);
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label="Ashoka Chakra"
    >
      <circle cx="50" cy="50" r="48" fill="none" stroke="currentColor" strokeWidth="4" />
      <circle cx="50" cy="50" r="8" fill="currentColor" />
      {spokes.map((i) => {
        const angle = (i * 360) / 24;
        const rad = (angle * Math.PI) / 180;
        // Round to 2 decimals and stringify to avoid SSR/CSR hydration
        // mismatches with long floating-point numbers.
        const x1 = (50 + 8 * Math.cos(rad)).toFixed(2);
        const y1 = (50 + 8 * Math.sin(rad)).toFixed(2);
        const x2 = (50 + 48 * Math.cos(rad)).toFixed(2);
        const y2 = (50 + 48 * Math.sin(rad)).toFixed(2);
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="currentColor"
            strokeWidth="1.5"
          />
        );
      })}
    </svg>
  );
}
