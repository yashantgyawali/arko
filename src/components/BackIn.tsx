"use client";

import Link from "next/link";
import { useMyRooms } from "@/lib/use-my-rooms";
import type { SavedRoom } from "@/lib/saved-room";

export function roomHref(room: SavedRoom): string {
  return room.isHost ? `/host/${room.code}` : `/room/${room.code}`;
}

/**
 * The way back into a room you never really left.
 *
 * Renders nothing at all when there is nowhere to go back to, which is the
 * common case — a first-time visitor should see the page they came for, not a
 * gap where this might have been.
 */
export function BackIn({ compact = false }: { compact?: boolean }) {
  return <BackInList rooms={useMyRooms()} compact={compact} />;
}

/**
 * The list on its own, for callers that already asked useMyRooms() what is
 * open — the landing page rearranges its other buttons around the answer, so
 * it needs to know before this renders.
 */
export function BackInList({ rooms, compact = false }: { rooms: SavedRoom[]; compact?: boolean }) {
  if (rooms.length === 0) return null;

  // One loud button per page. A page that is already asking you to join a
  // room should not also be shouting about a different one.
  if (compact) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {rooms.map((room) => (
          <Link
            key={room.code}
            href={roomHref(room)}
            style={{
              fontSize: 14.5,
              fontWeight: 700,
              color: "var(--red)",
              textDecoration: "underline",
              textUnderlineOffset: 3,
            }}
          >
            Go back to {room.name} →
          </Link>
        ))}
      </div>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 8,
        width: "100%",
        animation: "nFade 240ms ease",
      }}
    >
      <div
        style={{
          fontFamily: "var(--font-hand)",
          fontSize: 19,
          color: "var(--red)",
          textAlign: "center",
        }}
      >
        {rooms.length > 1 ? "the music is still on" : "the music is still on in there"}
      </div>

      {rooms.map((room) => (
        <Link
          key={room.code}
          href={roomHref(room)}
          className="btn btn-primary"
          aria-label={`Go back to ${room.name}, room code ${room.code.split("").join(" ")}`}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            width: "100%",
            padding: "14px 18px",
            textDecoration: "none",
            textAlign: "left",
          }}
        >
          <span style={{ flex: 1, minWidth: 0 }}>
            <span
              style={{
                display: "block",
                fontSize: 18,
                fontWeight: 800,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {room.name}
            </span>
            <span style={{ display: "block", fontSize: 12.5, fontWeight: 600, opacity: 0.85 }}>
              {room.isHost ? "you run this one" : "you are in this one"} · {room.code}
            </span>
          </span>
          <span style={{ fontSize: 15, fontWeight: 800, flex: "none" }}>Go back →</span>
        </Link>
      ))}
    </div>
  );
}
