"use client";

import { useEffect, useState } from "react";

/** The width at which a guest's screen stops being one thing at a time. */
export const WIDE_PX = 670;

/**
 * True once the window is wide enough to show the song and a second pane
 * at the same time. An unfolded folding phone clears this; a folded one,
 * and every ordinary phone, does not.
 *
 * Starts false and turns true after mount, because the server has no window
 * to measure and a guess that disagreed with the first paint would count as
 * a mismatch. The phone layout is the one worth guessing: it is what almost
 * everybody has.
 */
export function useWide(): boolean {
  const [wide, setWide] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${WIDE_PX}px)`);
    const read = () => setWide(mq.matches);
    read();
    mq.addEventListener("change", read);
    return () => mq.removeEventListener("change", read);
  }, []);

  return wide;
}
