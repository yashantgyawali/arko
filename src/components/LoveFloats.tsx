"use client";

import { useRoomContext } from "@/lib/room-context";

/**
 * Hearts going up the screen when somebody loves the song, the way a video
 * call floats a reaction. Everyone in the room sees every one of them, with
 * the name of whoever sent it, and they clear themselves up afterwards.
 */
export function LoveFloats() {
  const { loveFloats, members } = useRoomContext();

  if (loveFloats.length === 0) return null;

  return (
    <div className="love-floats" aria-hidden="true">
      {loveFloats.map((f) => {
        const name = members.find((m) => m.id === f.memberId)?.display_name ?? "someone";
        // Derived from the key, so a heart keeps its lane across re-renders
        // instead of hopping sideways every time the room state changes.
        const r = f.key % 1;
        return (
          <span
            key={f.key}
            className="love-float"
            style={{ right: `${8 + Math.floor(r * 52)}px`, animationDelay: `${Math.floor(r * 120)}ms` }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 20.4s-7.6-4.7-7.6-9.6a4.4 4.4 0 0 1 7.6-3 4.4 4.4 0 0 1 7.6 3c0 4.9-7.6 9.6-7.6 9.6z" />
            </svg>
            <span className="love-float-who">{name}</span>
          </span>
        );
      })}
    </div>
  );
}
