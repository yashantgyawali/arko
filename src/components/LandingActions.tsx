"use client";

import Link from "next/link";
import { BackInList } from "@/components/BackIn";
import { useMyRooms } from "@/lib/use-my-rooms";

/**
 * Host, join, or pick up where you left off.
 *
 * When there is a room to go back to it takes the top slot and the red, and
 * the other two step down to outlines — one loud thing at a time, and the
 * loud thing should be the one you most likely came back for.
 */
export function LandingActions() {
  const rooms = useMyRooms();
  const back = rooms.length > 0;

  return (
    <div
      style={{
        marginTop: back ? 30 : 40,
        display: "flex",
        flexDirection: "column",
        gap: 14,
        width: "100%",
        maxWidth: 320,
      }}
    >
      <BackInList rooms={rooms} />

      <Link
        href="/host/new"
        className={back ? "btn btn-secondary" : "btn btn-primary"}
        style={{
          padding: back ? "16px 24px" : "18px 24px",
          fontSize: back ? 17 : 19,
          textDecoration: "none",
          textAlign: "center",
          border: back ? "2px solid var(--ink)" : undefined,
        }}
      >
        Host a room
      </Link>
      <Link
        href="/join"
        className="btn btn-secondary"
        style={{
          padding: "16px 24px",
          fontSize: 17,
          textDecoration: "none",
          textAlign: "center",
          border: "2px solid var(--ink)",
        }}
      >
        Join a room
      </Link>
    </div>
  );
}
