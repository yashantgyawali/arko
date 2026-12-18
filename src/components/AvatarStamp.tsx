"use client";

import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { formatAvatar, randomAvatar, type Avatar as AvatarParts } from "@/lib/avatar";

/**
 * Your face, sitting in the name field.
 *
 * It lives inside the box you are already typing in, so picking one is not a
 * step: it is there while you type your name, and either the face or the
 * button at the far end deals another. Nobody standing in a doorway with the
 * music already on wants to work through four menus, and a face you were
 * handed is funnier than one you designed.
 */
export function AvatarStamp({
  value,
  onChange,
  name,
}: {
  value: AvatarParts;
  onChange: (a: AvatarParts) => void;
  name: string;
}) {
  const key = formatAvatar(value);

  // A hop on every change. Skipped on the first paint, where it would read
  // as the page still settling rather than as an answer to a tap.
  const first = useRef(true);
  const [hop, setHop] = useState(0);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setHop((n) => n + 1);
  }, [key]);

  /** Never hand back the face already on screen: a dead button reads broken. */
  function roll() {
    let next = randomAvatar();
    for (let i = 0; i < 8 && formatAvatar(next) === key; i++) next = randomAvatar();
    onChange(next);
  }

  return (
    <>
      {/* The face, tappable, at the left end. */}
      <button type="button" onClick={roll} aria-label="Give me a different face" className="stamp">
        <span key={hop} className="blob-hop" style={{ display: "block" }}>
          <Avatar avatar={key} name={name || "your face"} size={48} />
        </span>
      </button>

      {/* The same thing again at the right end, where it has room to be a
          button rather than a sticker stuck on the corner of the box. */}
      <button type="button" onClick={roll} aria-label="Give me a different face" className="reshuffle">
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M3 6h4l10 12h4" />
          <path d="M3 18h4l10-12h4" />
          <path d="M18 2.5 21.5 6 18 9.5" />
          <path d="M18 14.5 21.5 18 18 21.5" />
        </svg>
      </button>
    </>
  );
}
