"use client";

import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { formatAvatar, randomAvatar, type Avatar as AvatarParts } from "@/lib/avatar";

/**
 * Your face, sitting in the name field.
 *
 * It lives inside the box you are already typing in, so picking one is not a
 * step: it is there while you type your name, and tapping it deals another.
 * Nobody standing in a doorway with the music already on wants to work
 * through four menus, and a face you were handed is funnier than one you
 * designed.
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
    <button type="button" onClick={roll} aria-label="Give me a different face" className="stamp">
      <span key={hop} className="blob-hop" style={{ display: "block" }}>
        <Avatar avatar={key} name={name || "your face"} size={40} />
      </span>
      {/* Shuffle, on the corner of the blob: tap it for another one. */}
      <span className="stamp-next" aria-hidden="true">
        <svg
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          focusable="false"
        >
          <path d="M3 6h4l10 12h4" />
          <path d="M3 18h4l10-12h4" />
          <path d="M18 2.5 21.5 6 18 9.5" />
          <path d="M18 14.5 21.5 18 18 21.5" />
        </svg>
      </span>
    </button>
  );
}
