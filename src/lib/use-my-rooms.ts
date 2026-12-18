"use client";

import { useEffect, useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase/client";
import {
  serverSnapshotSavedRooms,
  setSavedRooms,
  snapshotSavedRooms,
  subscribeSavedRooms,
  type SavedRoom,
} from "@/lib/saved-room";

/**
 * The rooms you can walk straight back into.
 *
 * Closing a tab never took anyone out of a room — the member row stays, and
 * so does the anonymous session — but the only way back in was to type the
 * code again, which nobody remembers. This finds those rooms for you.
 *
 * Two passes. The device's own list paints first so the way back is on screen
 * before the network answers. Then the server says which rooms are really
 * still open, and that answer replaces the guess. Row-level security already
 * limits a `rooms` read to the rooms you are a member of, so there is nothing
 * to filter by hand here.
 */
export function useMyRooms(): SavedRoom[] {
  // Empty on the server and on the first client render, filled from the
  // device a frame later: localStorage does not exist while rendering on the
  // server, and pretending it does is what makes a page flicker on hydration.
  const rooms = useSyncExternalStore(
    subscribeSavedRooms,
    snapshotSavedRooms,
    serverSnapshotSavedRooms,
  );

  useEffect(() => {
    let cancelled = false;

    async function confirm() {
      // getSession, never signInAnonymously: a visitor who has only ever
      // looked at the landing page should not get an account out of it.
      const { data } = await supabase.auth.getSession();
      const userId = data.session?.user?.id;
      if (!userId) {
        // No session, so no member row anywhere — whatever this device
        // remembers is a room it can no longer open.
        if (!cancelled) setSavedRooms([]);
        return;
      }

      const since = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString();
      const { data: rows, error } = await supabase
        .from("rooms")
        .select("code,name,host_id,last_active_at")
        .is("retired_at", null)
        .gt("last_active_at", since)
        .order("last_active_at", { ascending: false })
        .limit(3);
      if (cancelled) return;
      // A failed read says nothing about whether the rooms are still there,
      // so leave what the device remembers alone.
      if (error || !rows) return;

      const fresh = rows.map((r) => ({
        code: r.code,
        name: r.name,
        isHost: r.host_id === userId,
        at: new Date(r.last_active_at).getTime(),
      }));
      setSavedRooms(fresh);
    }

    confirm().catch(() => {
      // Offline, or the client could not be built. The remembered list is
      // still the best thing to show.
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return rooms;
}
