"use client";

import { useEffect } from "react";

/**
 * Every button in the app squashes when you press it.
 *
 * One listener on the document rather than a prop on sixty buttons. It also
 * has to be JavaScript rather than an `:active` rule: a press is usually
 * over in eighty milliseconds, and an animation hung off `:active` dies with
 * the finger instead of springing back.
 *
 * The class only sets `scale`, which is its own property and multiplies with
 * whatever `transform` the button already carries, so a primary button still
 * drops into its own shadow while it squashes.
 */
export function PressPop() {
  useEffect(() => {
    function down(e: PointerEvent) {
      const el = (e.target as Element | null)?.closest?.("button");
      // The drag handle is held, not pressed, and a squash under a finger
      // that is about to drag a row reads as a glitch.
      if (!el || el.disabled || el.classList.contains("grip")) return;
      el.classList.remove("pressed");
      // Reading a layout value restarts an animation that is already on the
      // element, which is what makes a second tap feel as good as the first.
      void el.offsetWidth;
      el.classList.add("pressed");
    }
    function end(e: AnimationEvent) {
      if (e.animationName === "nSquash") (e.target as Element).classList.remove("pressed");
    }
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("animationend", end, true);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("animationend", end, true);
    };
  }, []);
  return null;
}
