"use client";

import { useEffect, useSyncExternalStore } from "react";

/**
 * December, and it takes itself down afterwards.
 *
 * Decided on the client rather than the server: the landing page is
 * prerendered, so a date read while building would freeze on whichever day
 * the deploy happened and either never arrive or never leave.
 */
function inSeason(now: Date): boolean {
  const month = now.getMonth();
  // All of December, then the twelve days, out on Epiphany.
  return month === 11 || (month === 0 && now.getDate() <= 6);
}

/** Set to "on" or "off" to see it — or not — in any month. */
const FORCE: "on" | "off" | null = null;

// Hand-spread rather than Math.random: 61 and 100 share no factors, so this
// walks the width without clumping, and the sky looks the same every time
// instead of occasionally dealing itself a bare patch.
const FLAKES = Array.from({ length: 16 }, (_, i) => ({
  left: (i * 61 + 7) % 100,
  size: 3 + (i % 4),
  seconds: 11 + ((i * 5) % 9),
  // Negative, so they are already falling on the first frame rather than
  // starting from an empty sky.
  delay: -(i * 1.7),
  drift: ((i % 5) - 2) * 18,
  opacity: 0.45 + (i % 3) * 0.18,
}));

const noop = () => () => {};

export function Seasonal() {
  // useSyncExternalStore rather than a mounted flag in state: same "server
  // says no, client decides" result without a setState in an effect.
  const on = useSyncExternalStore(
    noop,
    () => (FORCE ? FORCE === "on" : inSeason(new Date())),
    () => false,
  );

  useEffect(() => {
    const root = document.documentElement;
    if (!on) return;
    // One attribute carries the whole theme, so it all leaves together.
    root.dataset.season = "christmas";
    return () => {
      delete root.dataset.season;
    };
  }, [on]);

  if (!on) return null;

  return (
    <>
      <div className="lights-rail" aria-hidden="true">
        <div className="lights" />
      </div>
      <div className="snow" aria-hidden="true">
        {FLAKES.map((f, i) => (
          <span
            key={i}
            className="flake"
            style={{
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              opacity: f.opacity,
              animationDuration: `${f.seconds}s`,
              animationDelay: `${f.delay}s`,
              ["--drift" as string]: `${f.drift}px`,
            }}
          />
        ))}
      </div>
      <div className="drift" aria-hidden="true" />
    </>
  );
}
