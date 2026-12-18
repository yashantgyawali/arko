"use client";

import { formatAvatar, parseAvatar, type Avatar } from "@/lib/avatar";

const KEY = "arko:avatar";

/**
 * The face you picked last time.
 *
 * Nobody wants to rebuild their character every time they walk into a room,
 * and a face you have to redo is a face you stop bothering with.
 */
export function getSavedAvatar(): Avatar | null {
  if (typeof window === "undefined") return null;
  try {
    return parseAvatar(window.localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export function saveAvatar(avatar: Avatar): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, formatAvatar(avatar));
  } catch {
    // best-effort — never worth breaking the join flow over
  }
}
