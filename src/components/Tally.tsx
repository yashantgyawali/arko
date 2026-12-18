"use client";

import { useEffect, useRef } from "react";

/**
 * A score that rolls up to its new value instead of snapping to it.
 *
 * Writes to the node directly rather than through state: sixty frames a
 * second of setState would re-render the whole leaderboard sixty times a
 * second to change four characters.
 */
export function Tally({ value, ...rest }: { value: number } & React.HTMLAttributes<HTMLSpanElement>) {
  const node = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);

  useEffect(() => {
    const el = node.current;
    const from = shown.current;
    if (!el || from === value) return;
    const started = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min((now - started) / 620, 1);
      // Fast out of the gate, coasting into the number. Counting linearly
      // reads as a progress bar rather than as a score.
      const eased = 1 - Math.pow(1 - p, 3);
      const at = Math.round(from + (value - from) * eased);
      el.textContent = String(at);
      shown.current = at;
      if (p < 1) frame = requestAnimationFrame(tick);
      else shown.current = value;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  // Server and first paint show the real number, so nothing flashes a zero.
  return (
    <span ref={node} {...rest}>
      {value}
    </span>
  );
}
