"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * Rows that move because the data moved, animated.
 *
 * The browser has already drawn the new order by the time we hear about it,
 * so there is nothing left to animate towards. The trick is to go backwards:
 * measure where every row used to be, drop each one back there with a
 * transform, then let go on the next frame and let CSS carry it home. Two
 * reads and a write, no layout thrash per row.
 *
 * Returns the ref callback to hang on each row, keyed by whatever identifies
 * it. A row that was not on screen last time is left alone, so new rows
 * arrive rather than flying in from the top of the document.
 */
export function useFlip(keys: string[]) {
  const nodes = useRef(new Map<string, HTMLElement>());
  const tops = useRef(new Map<string, number>());
  // One string standing in for the order, so the effect re-runs when a row
  // moves, arrives or leaves, and not on every unrelated render.
  const order = keys.join("|");

  useLayoutEffect(() => {
    const moved: [HTMLElement, number][] = [];
    for (const [key, el] of nodes.current) {
      const was = tops.current.get(key);
      const now = el.getBoundingClientRect().top;
      tops.current.set(key, now);
      if (was === undefined || Math.abs(was - now) < 1) continue;
      moved.push([el, was - now]);
    }
    for (const [el, dy] of moved) {
      el.classList.remove("flipping");
      el.style.transform = `translateY(${dy}px)`;
    }
    if (!moved.length) return;
    const frame = requestAnimationFrame(() => {
      for (const [el] of moved) {
        el.classList.add("flipping");
        el.style.transform = "";
      }
    });
    return () => cancelAnimationFrame(frame);
    // Re-measured whenever the order or the membership changes.
  }, [order]);

  return (key: string) => (el: HTMLElement | null) => {
    if (el) nodes.current.set(key, el);
    else {
      nodes.current.delete(key);
      tops.current.delete(key);
    }
  };
}
