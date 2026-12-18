"use client";

import { useEffect, useRef, useState } from "react";
import type { MemberRow, VoteRow } from "@/lib/room-context";
import { Avatar } from "@/components/Avatar";

/**
 * Votes, flying.
 *
 * The meter tells you a song is in trouble. It does not tell you that it was
 * Priya, twice, within four seconds, which is the part a room actually wants
 * to see. Every vote that lands while the room is on the big screen is
 * thrown up as the voter's own face with the word they picked, and it flies
 * off.
 *
 * A vote is identified by who cast it on what: a person changing their mind
 * updates one row rather than inserting a second, so the same key coming
 * back with a different value is a new flight and the same value is not.
 */
type Flight = {
  key: string;
  id: number;
  value: "nein" | "ahoy";
  name: string;
  avatar: string | null;
  /** Where it launches from, as a percentage across. */
  lane: number;
  /** How far it drifts sideways on the way up, in pixels. */
  drift: number;
  tilt: number;
};

/** Stable per person, so the same face always comes up the same chute. */
function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

const LIFE_MS = 2600;

export function VoteFlights({
  votes,
  members,
  active,
}: {
  votes: VoteRow[];
  members: MemberRow[];
  active: boolean;
}) {
  const [flights, setFlights] = useState<Flight[]>([]);
  const seen = useRef(new Map<string, string>());
  const nextId = useRef(0);

  useEffect(() => {
    if (!active) {
      // Coming back later should not dump everything that happened while
      // the room was off the screen.
      seen.current = new Map(votes.map((v) => [`${v.member_id}:${v.queue_item_id}`, v.value]));
      setFlights([]);
      return;
    }
    const fresh: Flight[] = [];
    const now = new Map<string, string>();
    for (const v of votes) {
      const key = `${v.member_id}:${v.queue_item_id}`;
      now.set(key, v.value);
      if (seen.current.get(key) === v.value) continue;
      if (v.value !== "nein" && v.value !== "ahoy") continue;
      const member = members.find((m) => m.id === v.member_id);
      const h = hash(v.member_id);
      fresh.push({
        key,
        id: nextId.current++,
        value: v.value,
        name: member?.display_name ?? "someone",
        avatar: member?.avatar ?? null,
        // The pill is centred on its lane, so these stay clear of both
        // edges even when the name is a long one.
        lane: 18 + (h % 64),
        drift: ((h >> 7) % 120) - 60,
        tilt: ((h >> 3) % 14) - 7,
      });
    }
    seen.current = now;
    // A realtime row has to become a thing on the screen somewhere, and an
    // effect is where it happens. The roster is a dependency and costs
    // nothing: a rename finds no new votes and so throws nothing.
    if (fresh.length) setFlights((prev) => [...prev, ...fresh]);
  }, [votes, members, active]);

  // One timer per flight rather than a sweep, so each leaves exactly when
  // its own animation ends.
  useEffect(() => {
    if (!flights.length) return;
    const t = setTimeout(() => {
      const cutoff = flights[0].id;
      setFlights((prev) => prev.filter((f) => f.id > cutoff));
    }, LIFE_MS);
    return () => clearTimeout(t);
  }, [flights]);

  if (!active || !flights.length) return null;

  return (
    <div className="flights" aria-hidden="true">
      {flights.map((f) => (
        <div
          key={f.id}
          className={f.value === "nein" ? "flight flight-nein" : "flight flight-ahoy"}
          style={{
            left: `${f.lane}%`,
            ["--drift" as string]: `${f.drift}px`,
            ["--tilt" as string]: `${f.tilt}deg`,
          }}
        >
          <Avatar avatar={f.avatar} name={f.name} size={34} />
          <span className="flight-word">{f.value === "nein" ? "Nein!" : "Ahoy!"}</span>
          <span className="flight-name">{f.name}</span>
        </div>
      ))}
    </div>
  );
}
