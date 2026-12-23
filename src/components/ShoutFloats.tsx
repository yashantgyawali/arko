"use client";

import { useRoomContext } from "@/lib/room-context";

/**
 * What people are saying, drifting up over the song and then gone.
 *
 * Deliberately not a chat. There is no history, no unread count and nothing
 * to catch up on: you see what is said while you are looking, the way you
 * would hear it across a room. Someone who looks away misses it, which is
 * the point.
 */
export function ShoutFloats({ anchor = "stage" }: { anchor?: "stage" | "screen" }) {
  const { shouts, members } = useRoomContext();

  if (shouts.length === 0) return null;

  return (
    <div className={anchor === "screen" ? "shout-floats is-screen" : "shout-floats"}>
      {shouts.map((s) => {
        const name = members.find((m) => m.id === s.memberId)?.display_name ?? "someone";
        // Off the key, so a line keeps its place instead of hopping about
        // every time anything in the room changes.
        const r = s.key % 1;
        return (
          <span
            key={s.key}
            className={s.leaving ? "shout-float is-leaving" : "shout-float"}
            style={s.leaving ? undefined : { animationDelay: `${Math.floor(r * 90)}ms` }}
          >
            <b className="shout-who">{name}</b>
            <span className="shout-said">{s.text}</span>
          </span>
        );
      })}
    </div>
  );
}
