"use client";

import { useEffect, useRef, useState } from "react";

export type GuestScreen = "vote" | "search" | "room";

function NowPlayingIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="12" width="3.5" height="8" rx="1" fill="currentColor" />
      <rect x="10.25" y="6" width="3.5" height="14" rx="1" fill="currentColor" />
      <rect x="17.5" y="9.5" width="3.5" height="10.5" rx="1" fill="currentColor" />
    </svg>
  );
}

function AddSongIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
      <path d="M12 8V16M8 12H16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function RoomIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="8.5" cy="8" r="3" stroke="currentColor" strokeWidth="2" />
      <path d="M2.5 20c0-3.31 2.69-6 6-6s6 2.69 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="16.5" cy="9" r="2.4" stroke="currentColor" strokeWidth="2" />
      <path d="M14.8 14.3c2.72.42 4.7 2.78 4.7 5.7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

const TABS: { key: GuestScreen; label: string; Icon: () => React.JSX.Element }[] = [
  { key: "room", label: "Room", Icon: RoomIcon },
  { key: "vote", label: "Now playing", Icon: NowPlayingIcon },
  { key: "search", label: "Add a song", Icon: AddSongIcon },
];

/**
 * `wide` drops Now playing from the bar. On a screen with the room for it
 * the song is not somewhere you go: it is already there, in the column
 * beside this one, and a tab that takes you to what you are looking at is
 * just a dead key.
 */
export function TabBar({
  screen,
  onChange,
  wide = false,
}: {
  screen: GuestScreen;
  onChange: (s: GuestScreen) => void;
  wide?: boolean;
}) {
  const tabs = wide ? TABS.filter((t) => t.key !== "vote") : TABS;
  const index = Math.max(0, tabs.findIndex((t) => t.key === screen));
  // The pill stretches along the way and settles back. It is a class rather
  // than part of the transition so it can start and end with the travel.
  const [sliding, setSliding] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setSliding(true);
    const t = setTimeout(() => setSliding(false), 360);
    return () => clearTimeout(t);
  }, [index]);

  return (
    <nav
      className={sliding ? "tabbar sliding" : "tabbar"}
      aria-label="Sections"
      style={{ ["--tab-n" as string]: tabs.length }}
    >
      <span className="tab-pill" aria-hidden="true" style={{ ["--tab-i" as string]: index }} />
      {tabs.map((t) => {
        const active = screen === t.key;
        return (
          <button
            key={t.key}
            onClick={() => onChange(t.key)}
            className="tabbar-btn"
            aria-current={active ? "page" : undefined}
          >
            <t.Icon />
            <span>{t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
