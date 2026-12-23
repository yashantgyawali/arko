"use client";

import { useRef, useState } from "react";
import { SHOUT_MAX, useRoomContext } from "@/lib/room-context";

/** Long enough that nobody can hold the room down with it. */
const COOLDOWN_MS = 2500;

/**
 * The way in: a key that opens one line, and closes again the moment it is
 * sent. There is nowhere to read anything back, on purpose, so it stays a
 * thing you say rather than a thread you keep up with.
 */
export function ShoutBox() {
  const { sendShout, myMember } = useRoomContext();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [resting, setResting] = useState(false);
  const restUntil = useRef(0);

  if (!myMember) return null;

  const say = () => {
    const said = text.trim();
    if (!said) {
      setOpen(false);
      return;
    }
    if (Date.now() < restUntil.current) return;
    sendShout(said);
    setText("");
    setOpen(false);
    restUntil.current = Date.now() + COOLDOWN_MS;
    setResting(true);
    window.setTimeout(() => setResting(false), COOLDOWN_MS);
  };

  if (!open) {
    return (
      <button
        className="shout-key"
        onClick={() => setOpen(true)}
        disabled={resting}
        aria-label="Say something to the room"
        title={resting ? "Give it a second" : "Say something"}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
          <path d="M21 11.5a8.4 8.4 0 0 1-9 8.3 9 9 0 0 1-3.4-.6L3 21l1.9-5.2A8.3 8.3 0 0 1 4 11.5a8.4 8.4 0 0 1 9-8.3 8.4 8.4 0 0 1 8 8.3z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    );
  }

  return (
    <div className="shout-box">
      <input
        className="shout-input"
        autoFocus
        value={text}
        maxLength={SHOUT_MAX}
        placeholder="say something"
        aria-label="Say something to the room"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") say();
          if (e.key === "Escape") {
            setText("");
            setOpen(false);
          }
        }}
        onBlur={() => {
          if (!text.trim()) setOpen(false);
        }}
      />
      <button className="shout-send" onClick={say} aria-label="Say it">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
          <path d="M5 12h13M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
}
