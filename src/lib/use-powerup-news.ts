"use client";

import { useEffect, useRef, useState } from "react";
import type { RoomRow } from "@/lib/room-context";

/** Long enough to cover a slow realtime hop, short enough to still be news. */
const FRESH_MS = 12_000;
const HOLD_MS = 4_000;

/**
 * The line to show when somebody in the room spends points, or when a shield
 * stops a Nein, and nothing the rest of the time.
 *
 * The announcement lives on the room row, so it is still sitting there when
 * somebody opens the app an hour later. Anything older than a few seconds is
 * therefore history rather than news, and shouting about a shield from
 * twenty minutes ago on every page load would be baffling. Only a line that
 * arrived while this screen was watching gets shown.
 */
export function usePowerupNews(room: RoomRow | null): string | null {
  const text = room?.last_powerup ?? null;
  const at = room?.last_powerup_at ?? null;
  const [news, setNews] = useState<string | null>(null);
  const seen = useRef<string | null>(null);

  useEffect(() => {
    if (!text || !at || seen.current === at) return;
    seen.current = at;
    if (Date.now() - new Date(at).getTime() > FRESH_MS) return;
    setNews(text);
    const t = setTimeout(() => setNews(null), HOLD_MS);
    return () => clearTimeout(t);
  }, [text, at]);

  return news;
}
