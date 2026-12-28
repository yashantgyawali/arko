"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { upNextOrder } from "@/lib/derive";
import { songElapsedS } from "@/lib/format";
import { supabase } from "@/lib/supabase/client";
import { useAnonAuth } from "@/lib/use-anon-auth";
import { forgetRoom, rememberRoom } from "@/lib/saved-room";
import type { Database } from "@/lib/supabase/database.types";

export type RoomRow = Database["public"]["Tables"]["rooms"]["Row"];
export type MemberRow = Database["public"]["Tables"]["members"]["Row"];
export type QueueItemRow = Database["public"]["Tables"]["queue_items"]["Row"];
export type VoteRow = Database["public"]["Tables"]["votes"]["Row"];
export type ShieldRow = Database["public"]["Tables"]["shields"]["Row"];
export type LoveRow = Database["public"]["Tables"]["loves"]["Row"];

/** One heart on its way up the screen. Keyed rather than identified: the
 *  same person can set two going and they animate separately. */
export type LoveFloat = { key: number; memberId: string };
/** Something somebody said out loud. Never stored, never looked up again. */
export type Shout = {
  key: number;
  memberId: string;
  text: string;
  /** Milliseconds of being looked at still owed to this one. */
  left: number;
  leaving?: boolean;
};
/** Long enough for a line, short enough to read as it goes past. */
export const SHOUT_MAX = 80;
/**
 * How long one stays up, counted only while somebody is actually looking.
 *
 * Wall clock is the wrong clock here. A phone face down, a tab in the
 * background, a screen gone to sleep: all of them used to burn a line's time
 * while nobody could possibly see it, so you came back to having missed
 * something that was technically shown to you.
 */
const SHOUT_MS = 7000;
/** The fade once its time is up. */
const SHOUT_FADE_MS = 600;
/** How many wait at once. Enough to come back to, few enough that it is
 *  still a glance rather than a backlog. */
const SHOUT_KEEP = 4;

type RoomContextValue = {
  loading: boolean;
  notFound: boolean;
  authError: string | null;
  userId: string | null;
  room: RoomRow | null;
  members: MemberRow[];
  queue: QueueItemRow[];
  votes: VoteRow[];
  shields: ShieldRow[];
  loves: LoveRow[];
  loveFloats: LoveFloat[];
  shouts: Shout[];
  sendShout: (text: string) => void;
  /** Members whose own device is playing the song right now. */
  listeningIds: string[];
  /** Say whether this device is playing the song, for the host to see. */
  reportListening: (on: boolean) => void;
  myMember: MemberRow | null;
  nowPlaying: QueueItemRow | null;
  queued: QueueItemRow[];
  elapsedS: number;
  isPaused: boolean;
};

const RoomContext = createContext<RoomContextValue | null>(null);

export function useRoomContext() {
  const ctx = useContext(RoomContext);
  if (!ctx) throw new Error("useRoomContext must be used inside RoomProvider");
  return ctx;
}

// Matches the six-hour window retire_idle_rooms() uses server-side. Checked
// here too so a room that has gone quiet reads as closed immediately, rather
// than staying open until the next hourly sweep happens to run.
const IDLE_RETIRE_MS = 6 * 60 * 60 * 1000;

export function RoomProvider({
  code,
  children,
}: {
  code: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { userId, ready } = useAnonAuth();
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [room, setRoom] = useState<RoomRow | null>(null);
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [queue, setQueue] = useState<QueueItemRow[]>([]);
  const [votes, setVotes] = useState<VoteRow[]>([]);
  const [shields, setShields] = useState<ShieldRow[]>([]);
  const [loves, setLoves] = useState<LoveRow[]>([]);
  const [loveFloats, setLoveFloats] = useState<LoveFloat[]>([]);
  const [shouts, setShouts] = useState<Shout[]>([]);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const [listeningIds, setListeningIds] = useState<string[]>([]);
  /**
   * What this device is telling the room about itself. A ref because it has
   * to survive the channel being rebuilt and be ready the moment it joins.
   */
  const presenceRef = useRef<{ memberId: string | null; listening: boolean }>({
    memberId: null,
    listening: false,
  });
  const [elapsedS, setElapsedS] = useState(0);

  // initial fetch + auth error surfacing
  useEffect(() => {
    let cancelled = false;
    if (!ready) return;

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setAuthError(error.message);
      if (!data.session && !error) {
        setAuthError(
          "Couldn't start a session. Anonymous sign-in may be turned off for this project.",
        );
      }
    });

    async function load() {
      const { data, error } = await supabase
        .from("rooms")
        .select("*")
        .eq("code", code.toUpperCase())
        .maybeSingle();
      if (cancelled) return;
      if (error || !data) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      setRoom(data);
      const [{ data: memberRows }, { data: queueRows }, { data: shieldRows }, { data: loveRows }] =
        await Promise.all([
          supabase.from("members").select("*").eq("room_id", data.id),
          supabase
            .from("queue_items")
            .select("*")
            .eq("room_id", data.id)
            .order("position", { ascending: true }),
          supabase.from("shields").select("*").eq("room_id", data.id),
          supabase.from("loves").select("*").eq("room_id", data.id),
        ]);
      if (cancelled) return;
      setMembers(memberRows ?? []);
      setQueue(queueRows ?? []);
      setShields(shieldRows ?? []);
      setLoves(loveRows ?? []);
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [code, ready]);

  // realtime: room / members / queue_items
  const roomId = room?.id ?? null;
  useEffect(() => {
    if (!roomId) return;
    // Re-bind to a fresh const: TS does not carry the guard's narrowing into
    // nested closures below, so `roomId` itself still reads as `string | null`
    // inside resync() and the channel filters without this.
    const id = roomId;
    let cancelled = false;

    // Postgres changes realtime streams live events only — anything that
    // happens while the socket is disconnected is gone, never backfilled.
    // Mobile browsers routinely kill the websocket in the background (screen
    // lock, app switch), so without this a guest's phone freezes on whatever
    // was playing when it last had a connection until they manually reload.
    // Refetching fresh state every time the channel (re)connects — including
    // the very first connect — closes that gap.
    async function resync() {
      const [
        { data: roomRow },
        { data: memberRows },
        { data: queueRows },
        { data: shieldRows },
        { data: loveRows },
      ] =
        await Promise.all([
          supabase.from("rooms").select("*").eq("id", id).maybeSingle(),
          supabase.from("members").select("*").eq("room_id", id),
          supabase
            .from("queue_items")
            .select("*")
            .eq("room_id", id)
            .order("position", { ascending: true }),
          supabase.from("shields").select("*").eq("room_id", id),
          supabase.from("loves").select("*").eq("room_id", id),
        ]);
      if (cancelled) return;
      if (roomRow) setRoom(roomRow);
      setMembers(memberRows ?? []);
      setQueue(queueRows ?? []);
      setShields(shieldRows ?? []);
      setLoves(loveRows ?? []);
    }

    const channel = supabase
      .channel(`room:${id}`, { config: { broadcast: { self: true } } })
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "rooms", filter: `id=eq.${id}` },
        (payload) => {
          if (payload.eventType === "DELETE") return;
          setRoom(payload.new as RoomRow);
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "members", filter: `room_id=eq.${id}` },
        (payload) => {
          setMembers((prev) => {
            if (payload.eventType === "DELETE") {
              return prev.filter((m) => m.id !== (payload.old as MemberRow).id);
            }
            const row = payload.new as MemberRow;
            const exists = prev.some((m) => m.id === row.id);
            return exists ? prev.map((m) => (m.id === row.id ? row : m)) : [...prev, row];
          });
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "queue_items", filter: `room_id=eq.${id}` },
        (payload) => {
          setQueue((prev) => {
            if (payload.eventType === "DELETE") {
              return prev.filter((q) => q.id !== (payload.old as QueueItemRow).id);
            }
            const row = payload.new as QueueItemRow;
            const exists = prev.some((q) => q.id === row.id);
            const next = exists
              ? prev.map((q) => (q.id === row.id ? row : q))
              : [...prev, row];
            return next.sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at));
          });
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "shields", filter: `room_id=eq.${id}` },
        (payload) => {
          setShields((prev) => {
            if (payload.eventType === "DELETE") {
              return prev.filter((x) => x.id !== (payload.old as ShieldRow).id);
            }
            const row = payload.new as ShieldRow;
            const exists = prev.some((x) => x.id === row.id);
            return exists ? prev.map((x) => (x.id === row.id ? row : x)) : [...prev, row];
          });
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "loves", filter: `room_id=eq.${id}` },
        (payload) => {
          setLoves((prev) => {
            if (payload.eventType === "DELETE") {
              return prev.filter((x) => x.id !== (payload.old as LoveRow).id);
            }
            const row = payload.new as LoveRow;
            return prev.some((x) => x.id === row.id) ? prev : [...prev, row];
          });
          // A new love is a cheer as well as a list entry, so everyone in the
          // room watches one go up. Taking one back is nobody's business.
          if (payload.eventType !== "INSERT") return;
          const row = payload.new as LoveRow;
          const key = Date.now() + Math.random();
          setLoveFloats((prev) => [...prev, { key, memberId: row.member_id }]);
          window.setTimeout(() => {
            setLoveFloats((prev) => prev.filter((f) => f.key !== key));
          }, 2600);
        },
      )
      /**
       * Said out loud, not written down. This rides the socket on its own
       * rather than going through a table: there is nothing to store, nothing
       * to come back to, and nothing anybody has to clear up afterwards.
       *
       * Only who said it travels, never their name. Everyone already holds
       * the room's list of people and looks the name up there, so nobody can
       * put words in somebody else's mouth.
       */
      .on("broadcast", { event: "shout" }, ({ payload }) => {
        const said = payload as { memberId?: unknown; text?: unknown } | null;
        const memberId = typeof said?.memberId === "string" ? said.memberId : null;
        const raw = typeof said?.text === "string" ? said.text : "";
        const text = raw.trim().slice(0, SHOUT_MAX);
        if (!memberId || !text) return;
        const key = Date.now() + Math.random();
        setShouts((prev) => [...prev, { key, memberId, text, left: SHOUT_MS }].slice(-SHOUT_KEEP));
      })
      /**
       * Who is actually playing the song on their own device.
       *
       * Presence rather than a column: it is about a device being here and
       * switched on this second, not a fact about a person. It clears itself
       * when a tab closes or a phone drops off, so the host is never told
       * somebody is listening when they shut the lid an hour ago.
       */
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<{ memberId?: string; listening?: boolean }>();
        const on = new Set<string>();
        for (const entries of Object.values(state)) {
          for (const e of entries) {
            if (e.listening && typeof e.memberId === "string") on.add(e.memberId);
          }
        }
        const next = Array.from(on).sort();
        setListeningIds((prev) =>
          prev.length === next.length && prev.every((x, i) => x === next[i]) ? prev : next,
        );
      })
      .subscribe((status) => {
        if (status !== "SUBSCRIBED") return;
        resync();
        if (presenceRef.current.memberId) channel.track(presenceRef.current);
      });

    channelRef.current = channel;

    // Belt and suspenders: some mobile browsers fire visibility/online events
    // well before the socket itself notices it dropped. Resync eagerly rather
    // than wait for the channel to realize it needs to reconnect.
    const onWake = () => {
      if (document.visibilityState === "visible") resync();
    };
    document.addEventListener("visibilitychange", onWake);
    window.addEventListener("focus", onWake);
    window.addEventListener("online", onWake);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onWake);
      window.removeEventListener("focus", onWake);
      window.removeEventListener("online", onWake);
      channelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [roomId]);

  // realtime: votes for whatever is currently playing
  const nowPlayingId = room?.now_playing_id ?? null;
  useEffect(() => {
    if (!nowPlayingId) {
      setVotes([]);
      return;
    }
    const id = nowPlayingId; // see the room/members/queue_items effect above
    let cancelled = false;

    async function resync() {
      const { data } = await supabase.from("votes").select("*").eq("queue_item_id", id);
      if (!cancelled) setVotes(data ?? []);
    }

    const channel = supabase
      .channel(`votes:${id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "votes",
          filter: `queue_item_id=eq.${id}`,
        },
        (payload) => {
          setVotes((prev) => {
            if (payload.eventType === "DELETE") {
              const old = payload.old as VoteRow;
              return prev.filter((v) => v.member_id !== old.member_id);
            }
            const row = payload.new as VoteRow;
            const exists = prev.some((v) => v.member_id === row.member_id);
            return exists
              ? prev.map((v) => (v.member_id === row.member_id ? row : v))
              : [...prev, row];
          });
        },
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") resync();
      });

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [nowPlayingId]);

  const myMember = useMemo(
    () => members.find((m) => m.user_id === userId) ?? null,
    [members, userId],
  );

  /**
   * A line's time runs only while the room is actually on screen, so one that
   * arrives while a phone is in a pocket is still there to be read when it
   * comes back out. Hidden, the clock simply stops.
   */
  const anyShouts = shouts.length > 0;
  useEffect(() => {
    if (!anyShouts) return;
    const TICK = 250;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      setShouts((prev) => {
        const next: Shout[] = [];
        for (const s of prev) {
          const left = s.left - TICK;
          if (left > 0) {
            next.push({ ...s, left });
          } else if (!s.leaving) {
            next.push({ ...s, leaving: true, left: SHOUT_FADE_MS });
          }
          // Faded out: it just does not come along.
        }
        return next;
      });
    }, TICK);
    return () => clearInterval(timer);
  }, [anyShouts]);

  /**
   * Tell the room whether this device is playing the song. The host reads it
   * off presence, so it says what is true now rather than what was allowed
   * once.
   */
  const reportListening = useCallback((on: boolean) => {
    presenceRef.current = { ...presenceRef.current, listening: on };
    if (presenceRef.current.memberId) void channelRef.current?.track(presenceRef.current);
  }, []);

  /**
   * Say something to the room. It goes out over the socket and is gone when
   * it fades: nothing is written down, so there is no history to scroll back
   * through and nothing to delete.
   */
  const sayAs = myMember?.id ?? null;
  useEffect(() => {
    presenceRef.current = { ...presenceRef.current, memberId: sayAs };
    if (sayAs) void channelRef.current?.track(presenceRef.current);
  }, [sayAs]);
  const sendShout = useCallback(
    (text: string) => {
      const said = text.trim().slice(0, SHOUT_MAX);
      const channel = channelRef.current;
      if (!said || !channel || !sayAs) return;
      channel.send({
        type: "broadcast",
        event: "shout",
        payload: { memberId: sayAs, text: said },
      });
    },
    [sayAs],
  );
  // Must actually be playing. resync() fetches the room and the queue as three
  // separate statements, so the two can straddle an advance and briefly
  // disagree — pointing now_playing_id at a row the queue already shows as
  // played. Requiring status here keeps a half-updated snapshot from being
  // treated as the current song.
  const nowPlaying = useMemo(
    () => queue.find((q) => q.id === room?.now_playing_id && q.status === "playing") ?? null,
    [queue, room?.now_playing_id],
  );

  // The room is paused for everyone or nobody — the host's Pause writes it to
  // the current song, so every client freezes at the same point.
  const isPaused = !!nowPlaying?.paused_at;

  // Elapsed ticker. All the actual arithmetic lives in songElapsedS so the
  // host's seek offset and every guest's clock are computed the same way.
  // While paused there is nothing to tick — the value is pinned.
  const anchor = nowPlaying?.audio_started_at ?? room?.started_at ?? null;
  const pausedAt = nowPlaying?.paused_at ?? null;
  const pausedMs = nowPlaying?.paused_ms ?? 0;
  useEffect(() => {
    if (!anchor) {
      setElapsedS(0);
      return;
    }
    const song = { audio_started_at: anchor, paused_at: pausedAt, paused_ms: pausedMs };
    const tick = () => setElapsedS(songElapsedS(song, anchor));
    tick();
    if (pausedAt) return;
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [anchor, pausedAt, pausedMs, room?.now_playing_id]);

  // Real running order, not insertion order — the server rotates between
  // queuers, so sorting by position would show a sequence that never happens.
  const queued = useMemo(() => upNextOrder(queue), [queue]);

  // A retired room has no live queue, no playback and refuses writes, so there
  // is nothing to show — send people home instead of dropping them into a dead
  // room with a stale queue.
  const retired =
    !!room &&
    (!!room.retired_at || Date.now() - new Date(room.last_active_at).getTime() > IDLE_RETIRE_MS);
  useEffect(() => {
    if (retired) router.replace("/");
  }, [retired, router]);

  // Note the room down on this device, so closing the tab and opening arko
  // again offers the way back in rather than an empty code box. Every route
  // into a room goes through here — joining, hosting, claiming a handover —
  // so this one line covers all of them. A room that has closed, or one this
  // device cannot open, is struck off the same way.
  const myMemberId = myMember?.id ?? null;
  useEffect(() => {
    if (!room) return;
    if (retired || notFound) {
      forgetRoom(room.code);
      return;
    }
    if (!myMemberId) return; // removed from the room, or never a member of it
    rememberRoom({ code: room.code, name: room.name, isHost: room.host_id === userId });
  }, [room, retired, notFound, myMemberId, userId]);

  const value: RoomContextValue = {
    loading,
    notFound,
    authError,
    userId,
    room,
    members,
    queue,
    votes,
    shields,
    loves,
    loveFloats,
    shouts,
    sendShout,
    listeningIds,
    reportListening,
    myMember,
    nowPlaying,
    queued,
    elapsedS,
    isPaused,
  };

  if (retired) {
    return (
      <div style={{ minHeight: "var(--app-h)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24, textAlign: "center" }}>
        <div>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>This room has closed</div>
          <div style={{ color: "var(--brown)", fontSize: 14 }}>Taking you home…</div>
        </div>
      </div>
    );
  }

  return <RoomContext.Provider value={value}>{children}</RoomContext.Provider>;
}

export function useLiveMemberCount() {
  const { members } = useRoomContext();
  return members.length;
}
