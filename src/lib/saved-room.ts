"use client";

const KEY = "arko:rooms";
const MAX = 3;

/**
 * Matches the six-hour window retire_idle_rooms() uses server-side, so a room
 * this device remembers stops being offered at the same moment the server
 * stops keeping it alive.
 */
const IDLE_MS = 6 * 60 * 60 * 1000;

export type SavedRoom = {
  code: string;
  name: string;
  isHost: boolean;
  /** When this device last had the room open. Milliseconds. */
  at: number;
};

/**
 * The rooms this device is in, kept locally.
 *
 * The server already knows — a member row is all it takes, and RLS hands back
 * exactly the rooms you belong to. This copy exists only so the landing page
 * can offer you the way back on the first frame, instead of after a round
 * trip. Anything here is a guess until the server confirms it.
 */
function read(): SavedRoom[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cutoff = Date.now() - IDLE_MS;
    return parsed
      .filter(
        (r): r is SavedRoom =>
          !!r &&
          typeof r === "object" &&
          typeof (r as SavedRoom).code === "string" &&
          typeof (r as SavedRoom).name === "string" &&
          typeof (r as SavedRoom).isHost === "boolean" &&
          typeof (r as SavedRoom).at === "number" &&
          (r as SavedRoom).at > cutoff,
      )
      .sort((a, b) => b.at - a.at)
      .slice(0, MAX);
  } catch {
    return [];
  }
}

function write(rooms: SavedRoom[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(rooms.slice(0, MAX)));
  } catch {
    // best-effort — private browsing and a full quota both throw here, and
    // neither is worth breaking a page over
  }
  for (const l of listeners) l();
}

const EMPTY: SavedRoom[] = [];
const listeners = new Set<() => void>();
let cached: SavedRoom[] = EMPTY;
let cachedKey = "[]";

/**
 * The list as one stable array.
 *
 * useSyncExternalStore compares snapshots by identity, so handing back a
 * freshly parsed array every call would re-render forever. The parsed result
 * is compared by value instead, and the previous array is kept whenever
 * nothing actually changed.
 */
export function snapshotSavedRooms(): SavedRoom[] {
  const next = read();
  const key = JSON.stringify(next);
  if (key !== cachedKey) {
    cached = next;
    cachedKey = key;
  }
  return cached;
}

export function subscribeSavedRooms(onChange: () => void): () => void {
  listeners.add(onChange);
  // Another tab of the same app writing the list counts as a change here.
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function serverSnapshotSavedRooms(): SavedRoom[] {
  // Nothing is known about the device while rendering on the server, and
  // claiming otherwise is what makes a page flicker on hydration.
  return EMPTY;
}

export function rememberRoom(room: Omit<SavedRoom, "at">): void {
  const rest = read().filter((r) => r.code !== room.code);
  write([{ ...room, at: Date.now() }, ...rest]);
}

export function forgetRoom(code: string): void {
  write(read().filter((r) => r.code !== code));
}

/** Replaces the whole list with what the server just said is true. */
export function setSavedRooms(rooms: SavedRoom[]): void {
  write(rooms);
}
