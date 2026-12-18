"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useRoomContext, type MemberRow, type QueueItemRow, type RoomRow } from "@/lib/room-context";
import {
  MAX_ROOM_NAME,
  cancelHostHandoff,
  clearVerdict,
  createHostHandoff,
  hostSkip,
  markNowPlayingFinished,
  markPlaybackStarted,
  pausePlayback,
  removeFromQueue,
  removeMember,
  resumePlayback,
  updateRoomSettings,
} from "@/lib/actions";
import { voteCounts } from "@/lib/derive";
import { MIN_LOCK_MEMBERS, SITE_URL, inviteLink, mmss, relativeTime, roomSize, songElapsedS, threshold, thumb, type SkipRule } from "@/lib/format";
import { STALLED, useYouTubePlayer } from "@/lib/use-youtube-player";
import { VoteMeter } from "@/components/VoteMeter";
import { VerdictOverlay } from "@/components/VerdictOverlay";
import { Logo } from "@/components/Logo";
import { InviteQr } from "@/components/host/InviteQr";
import { Avatar } from "@/components/Avatar";
import { TitleIcon } from "@/components/TitleIcon";
import { VoteFlights } from "@/components/host/VoteFlights";
import { usePowerupNews } from "@/lib/use-powerup-news";
import { Karaoke } from "@/components/host/Karaoke";

/** Whether this host wants the words on the video. */
const KARAOKE_KEY = "arko:karaoke";

export function HostConsole() {
  const { loading, notFound, authError, userId, room, members, votes, queue, nowPlaying, queued, elapsedS, isPaused } =
    useRoomContext();
  const [showSettings, setShowSettings] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [copied, setCopied] = useState<"link" | null>(null);
  const lastLoadedRef = useRef<string | null>(null);
  const isHost = !!room && !!userId && room.host_id === userId;

  /**
   * Present mode pins the stage over the viewport with CSS and asks for
   * real fullscreen on top of that. It is deliberately that way round: the
   * fullscreen API is refused in plenty of places, an embedded frame among
   * them, and a button that silently does nothing is worse than one that
   * does most of what it promised. The CSS half always works.
   *
   * Neither half moves the player's node in the tree, which matters: the
   * YouTube API rewrote that node into an iframe, and re-parenting it tears
   * the player down.
   */
  const togglePresent = () => {
    const el = stageRef.current;
    if (presenting) {
      setPresenting(false);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      return;
    }
    setPresenting(true);
    el?.requestFullscreen?.().catch(() => {});
  };

  // Leaving fullscreen by the browser's own control, rather than by the
  // button, should take the room off the big screen too.
  useEffect(() => {
    const sync = () => {
      if (!document.fullscreenElement) setPresenting((on) => (on ? false : on));
    };
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  // Escape is what people reach for, whether or not fullscreen took.
  useEffect(() => {
    if (!presenting) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setPresenting(false);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
    // The page behind must not scroll under a screen nobody is looking past.
    const had = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = had;
      document.removeEventListener("keydown", key);
    };
  }, [presenting]);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(null), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const { containerRef, loadVideo, play, pause, stop, resume, needsTap } = useYouTubePlayer(
    () => {
      // lastLoadedRef, not nowPlaying: this reports the end of the song the
      // player was actually playing. Reading nowPlaying here would name
      // whatever became current in the meantime, which is exactly the
      // mistarget the fencing token exists to prevent.
      const endedId = lastLoadedRef.current;
      if (room && isHost && endedId) markNowPlayingFinished(room.id, endedId).catch(console.error);
    },
    (code) => {
      if (!room || !isHost) return;
      // Surfaced, never acted on: a song leaves the queue only on a real vote
      // or the host's own explicit Skip. Auto-skipping here meant a transient
      // player error silently threw away a song the room never got to hear.
      setPlaybackError(youtubeErrorReason(code));
    },
    () => {
      if (room && isHost) markPlaybackStarted(room.id).catch(console.error);
    },
  );

  // Cleared when the song changes, not on a timer: it now asks the host to
  // decide something, so it has to stay up until there's nothing to decide.
  useEffect(() => {
    setPlaybackError(null);
  }, [nowPlaying?.id]);

  useEffect(() => {
    // Keyed on the queue item, not the video: the same video legitimately
    // appears twice in a row (people queue duplicates), and keying on video_id
    // meant the player was never reloaded for the second one. It then sat in
    // ENDED, never re-entered PLAYING, never stamped audio_started_at — and
    // since a song that never started can no longer be finished, that would
    // strand the room on it forever.
    if (nowPlaying && lastLoadedRef.current !== nowPlaying.id) {
      lastLoadedRef.current = nowPlaying.id;
      // Only a song that genuinely started playing can be resumed part-way —
      // that's what a host refreshing mid-song needs. Measuring instead from
      // rooms.started_at (set server-side the moment the song was queued up)
      // meant any gap before audio actually began counted as playback, and
      // any skew between the browser clock and the Postgres clock counted
      // too. An offset past the end makes YouTube fire ENDED at once, which
      // reads as "the song finished" — so it's clamped inside the song.
      const elapsed = Math.floor(songElapsedS(nowPlaying, room?.started_at ?? null));
      const offset = nowPlaying.audio_started_at
        ? Math.max(0, Math.min(elapsed, Math.max(0, nowPlaying.duration_s - 5)))
        : 0;
      loadVideo(nowPlaying.video_id, offset);
    } else if (!nowPlaying && lastLoadedRef.current !== null) {
      lastLoadedRef.current = null;
      stop();
    }
  }, [nowPlaying, loadVideo, stop]);

  // Follow the room's pause state, so a pause from one host tab or device
  // applies to the player wherever the audio is actually coming from. Acts
  // only on a change: re-issuing play() on every render would fight the
  // blocked-autoplay prompt.
  const wasPausedRef = useRef<boolean | null>(null);
  useEffect(() => {
    if (wasPausedRef.current === null) {
      wasPausedRef.current = isPaused;
      return;
    }
    if (wasPausedRef.current === isPaused) return;
    wasPausedRef.current = isPaused;
    if (isPaused) pause();
    else play();
  }, [isPaused, pause, play]);

  useEffect(() => {
    if (!room?.last_verdict || !room.last_verdict_at) return;
    const hold = room.last_verdict === "nein" ? 2400 : 1900;
    const t = setTimeout(() => clearVerdict(room.id).catch(console.error), hold);
    return () => clearTimeout(t);
  }, [room?.id, room?.last_verdict, room?.last_verdict_at]);

  // A skip's own RPC advances the queue to the next song in the same update
  // that sets last_verdict, so `room.now_playing_id` already points at the
  // new song on this very render — but the room-context provider only swaps
  // `votes` over to match it in an effect, which hasn't run yet this render.
  // Snapshotting here, during render, catches the tally the instant it
  // changes, while `votes` still belongs to the song that just got voted on.
  const powerupNews = usePowerupNews(room);
  const [karaoke, setKaraoke] = useState(true);
  // Read in an effect rather than during render: the console is rendered on
  // the server first, and an inline read would mismatch on hydration.
  useEffect(() => {
    try {
      setKaraoke(window.localStorage.getItem(KARAOKE_KEY) !== "off");
    } catch {
      // Private browsing. It still toggles, it just will not be remembered.
    }
  }, []);
  const toggleKaraoke = () => {
    setKaraoke((on) => {
      try {
        window.localStorage.setItem(KARAOKE_KEY, on ? "off" : "on");
      } catch {
        // As above.
      }
      return !on;
    });
  };
  const verdictTallyRef = useRef<{ nein: number; ahoy: number; total: number } | null>(null);
  const lastVerdictAtRef = useRef<string | null>(null);
  const { nein: liveNein, ahoy: liveAhoy } = voteCounts(votes);
  if (room?.last_verdict_at && room.last_verdict_at !== lastVerdictAtRef.current) {
    lastVerdictAtRef.current = room.last_verdict_at;
    verdictTallyRef.current = { nein: liveNein, ahoy: liveAhoy, total: roomSize(members) };
  }

  if (authError) return <Centered>{authError}</Centered>;
  if (loading) return <Centered>Loading room…</Centered>;
  // Nothing to host here, so don't strand them on a dead console. This is
  // also how an outgoing host lands home after handing the room over: they
  // are no longer the host or a member, so the room stops being readable to
  // them at all and never reaches the host_id check below.
  if (notFound || !room) {
    return <SentHome message="This room isn't yours to host any more" />;
  }
  if (userId && room.host_id !== userId) {
    return <SentHome message="You've handed over the room" />;
  }

  const total = roomSize(members);
  const rule = room.skip_rule as SkipRule;
  const th = threshold(rule, total);
  const { nein, ahoy } = voteCounts(votes);
  const played = queue.filter((q) => q.status === "played").length;
  const skipped = queue.filter((q) => q.status === "skipped").length;
  const neinsTonight = members.reduce((a, m) => a + m.neins_cast, 0);
  const recentActivity = [...queue].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 6);
  // The host never votes or gets scored — showing up in this leaderboard
  // would read as the host competing in their own room.
  const ranked = members
    .filter((m) => !m.is_host)
    .sort((a, b) => b.points + b.points_spent - (a.points + a.points_spent));

  // The invite has to carry the code, or the guest still has to be told it.
  const copyInvite = () => {
    navigator.clipboard?.writeText(inviteLink(room.code)).catch(() => {});
    setCopied("link");
  };

  // Nothing playing means the most useful thing on this screen is how to
  // get into the room, so that is what the stage shows. A host opening a
  // fresh room used to be met by four boxes reporting zero.
  const inviting = !nowPlaying;
  const scored = ranked.some((m) => m.points + m.points_spent > 0);

  return (
    <div className="console-shell">
      <header className="console-bar">
        <Logo height={26} />
        <div className="console-bar-name">{room.name}</div>

        {members.length > 0 && (
          <button
            onClick={() => setShowMembers(true)}
            className="console-faces"
            aria-label={`${total} in the room. Open the list.`}
            title="Who's in the room"
          >
            {members.slice(0, 5).map((m) => (
              <span key={m.id} style={{ marginLeft: -8, display: "block" }}>
                <Avatar avatar={m.avatar} name={m.display_name} size={30} />
              </span>
            ))}
            <span className="console-count">{total}</span>
          </button>
        )}

        <button onClick={copyInvite} className="console-code" title="Copy the invite link">
          <span>{copied === "link" ? "Copied" : room.code}</span>
        </button>
        <button
          onClick={() => setShowStats(true)}
          className="console-gear"
          aria-label="How the night is going"
          title="How the night is going"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <rect x="3" y="12" width="4.2" height="9" rx="1.4" />
            <rect x="9.9" y="6" width="4.2" height="15" rx="1.4" />
            <rect x="16.8" y="9.5" width="4.2" height="11.5" rx="1.4" />
          </svg>
        </button>
        <button
          onClick={togglePresent}
          className="console-gear"
          aria-label={presenting ? "Leave present mode" : "Present on the big screen"}
          title={presenting ? "Leave present mode" : "Present on the big screen"}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            {presenting ? (
              <>
                <path d="M9 3v6H3M15 21v-6h6" />
                <path d="M9 9 3.5 3.5M15 15l5.5 5.5" />
              </>
            ) : (
              <>
                <path d="M3 9V3h6M21 15v6h-6" />
                <path d="M3 3l6.5 6.5M21 21l-6.5-6.5" />
              </>
            )}
          </svg>
        </button>
        <button onClick={() => setShowSettings(true)} className="console-gear" aria-label="Room settings" title="Room settings">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="3.2" />
            <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1A1.6 1.6 0 0 0 7.5 19.4a1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0-1.1-2.7H1a2 2 0 1 1 0-4h.1A1.6 1.6 0 0 0 2.6 7.5a1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H7a1.6 1.6 0 0 0 1-1.5V1a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V7a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z" />
          </svg>
        </button>
      </header>

      <main className="console-main">
        {playbackError && (
          <div className="console-alarm">
            {playbackError} Hit Skip to move on. The room keeps it otherwise.
          </div>
        )}

        <div className="console-deck">
          <div className="console-left">
        <div ref={stageRef} className={`stage${inviting ? " stage-inviting" : ""}${presenting ? " stage-present" : ""}`}>
          {/* Always mounted — the YouTube API rewrites this node's DOM itself
              (div becomes an iframe), so React must never unmount/remount it
              or it fights the API's own manipulation and crashes. When
              there's nothing to play we cover it instead of removing it. */}
          <div ref={containerRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
          {/* YouTube's own chrome is already off (controls: 0), but the
              player still takes a click as play/pause and still shows its
              title bar on hover. Nothing should reach it: the Pause and Skip
              buttons below are the only way to drive this room, because they
              also tell every guest's clock what happened. */}
          <div className="stage-shield" aria-hidden="true" />
          {/* On the stage rather than beside it, so the room sees it on the
              big screen too. */}
          {powerupNews && (
            <div className="stage-news" role="status">
              {powerupNews}
            </div>
          )}
          {nowPlaying && (
            <>
              {/* On a wide screen these sit on the hero itself, over a scrim
                  at the foot of the video. On a phone the stage is barely
                  two hundred pixels tall, so the same bar is pushed just
                  below it rather than covering a third of the song. */}
              <div className="stage-bar">
                {/* Inside the bar, above the keys, rather than floating
                    somewhere over the video. The bar is anchored to the
                    bottom and grows upward, so the words clear the buttons
                    at every size without a number to keep in step, and the
                    bar's own scrim is what makes them readable over a
                    bright frame. */}
                {karaoke && !presenting && <Karaoke />}
                <div className="stage-keys">
                <button
                  onClick={() => {
                    if (needsTap) return resume();
                    // Pause is written to the room so every guest's clock
                    // stops with the music, then applied locally.
                    if (isPaused) {
                      resumePlayback(room.id, nowPlaying.id).catch(console.error);
                      play();
                    } else {
                      pausePlayback(room.id, nowPlaying.id).catch(console.error);
                      pause();
                    }
                  }}
                  className="stage-key stage-key-go"
                  aria-label={needsTap ? "Tap to play" : isPaused ? "Play" : "Pause"}
                >
                  {isPaused || needsTap ? (
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>
                  ) : (
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="7" y="5" width="3.6" height="14" rx="1.2" /><rect x="13.4" y="5" width="3.6" height="14" rx="1.2" /></svg>
                  )}
                  <span>{needsTap ? "Tap to play" : isPaused ? "Play" : "Pause"}</span>
                </button>
                <button
                  onClick={() => hostSkip(room.id, nowPlaying.id).catch(console.error)}
                  className="stage-key"
                  aria-label="Skip this song now"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 5.5v13l9-6.5z" /><rect x="15.5" y="5.5" width="3.2" height="13" rx="1.1" /></svg>
                  <span>Skip</span>
                </button>
                <button
                  onClick={toggleKaraoke}
                  className={karaoke ? "stage-key stage-key-on" : "stage-key"}
                  aria-pressed={karaoke}
                  aria-label={karaoke ? "Hide the words" : "Show the words"}
                >
                  <TitleIcon name="megaphone" color="currentColor" size={20} />
                  <span>Words</span>
                </button>
                </div>

                {/* Under the keys. The played part of the song is a pen
                    stroke that wanders rather than a rule, with a note
                    bobbing along at the head of it. */}
                <div className="stage-track">
                  <span className="stage-time">{mmss(Math.min(elapsedS, nowPlaying.duration_s))}</span>
                  <div className="stage-line-wrap">
                    <div className="stage-line">
                      <div
                        className="stage-line-fill"
                        style={{ width: `${Math.min(100, (elapsedS / nowPlaying.duration_s) * 100)}%` }}
                      />
                    </div>
                    <span
                      className="stage-head"
                      aria-hidden="true"
                      style={{ left: `${Math.min(100, (elapsedS / nowPlaying.duration_s) * 100)}%` }}
                    >
                      <TitleIcon name="musical-notes" color="var(--yellow)" size={21} />
                    </span>
                  </div>
                  <span className="stage-time">{mmss(nowPlaying.duration_s)}</span>
                </div>
              </div>

              {/* Everything the room needs while the console's own layout is
                  off the screen: what is playing, how the vote stands, and
                  the code, so somebody can still join from the sofa. */}
              {presenting && (
                <div className="present-chrome">
                  <div className="present-code">{room.code}</div>
                  {/* What is coming is the thing people argue about, and the
                      thing anyone paying to move a song up a slot needs to
                      see before they spend it. One song, not the queue. */}
                  {queued[0] && (
                    <div className="present-next">
                      <div className="present-next-label">up next</div>
                      <div className="present-next-title">{queued[0].title}</div>
                      <div className="present-next-by">
                        {queued[0].artist}
                        <span className="stage-dot">·</span>
                        {members.find((m) => m.id === queued[0].added_by)?.display_name ?? "someone"}
                      </div>
                    </div>
                  )}
                  <div className="present-foot">
                    {karaoke && <Karaoke />}
                    <div className="present-foot-row">
                    <div className="present-song">
                      <div className="present-title">{nowPlaying.title}</div>
                      <div className="present-by">
                        {nowPlaying.artist}
                        <span className="stage-dot">·</span>
                        {members.find((m) => m.id === nowPlaying.added_by)?.display_name ?? "someone"} put it on
                      </div>
                    </div>
                    <div className="present-vote">
                      <VoteMeter
                        neinPct={(nein / total) * 100}
                        ahoyPct={(ahoy / total) * 100}
                        thresholdPct={(th / total) * 100}
                        compact
                        showThreshold={false}
                      />
                      <div className="present-tally">
                        {nein} Nein <span>·</span> {ahoy} Ahoy
                      </div>
                    </div>
                    </div>
                  </div>
                </div>
              )}
              <VoteFlights votes={votes} members={members} active={presenting} />
            </>
          )}
          {inviting && (
            <div className="stage-invite">
              <div className="stage-invite-hand">{total > 0 ? "nothing queued yet" : "waiting for the room"}</div>
              <div className="stage-code">{room.code}</div>
              <div className="stage-invite-row">
                <div className="stage-qr">
                  <InviteQr code={room.code} size={116} />
                </div>
                <div>
                  <div className="stage-invite-host">{SITE_URL.replace(/^https?:\/\//, "")}</div>
                  <div className="stage-invite-sub">Scan it, or type the code. No app, no account.</div>
                  <button onClick={copyInvite} className="btn btn-ink stage-invite-btn">
                    {copied === "link" ? "Link copied" : "Copy invite link"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {nowPlaying ? (
          <div className="stage-under">
            <div className="stage-title">{nowPlaying.title}</div>
            <div className="stage-by">
              {nowPlaying.artist}
              <span className="stage-dot">·</span>
              {members.find((m) => m.id === nowPlaying.added_by)?.display_name ?? "someone"} put it on
            </div>

            <div className="stage-meter">
              <VoteMeter
                neinPct={(nein / total) * 100}
                ahoyPct={(ahoy / total) * 100}
                thresholdPct={(th / total) * 100}
                compact
                showThreshold={false}
              />
              <span className="stage-tally">
                {nein} Nein · {ahoy} Ahoy
              </span>
            </div>

            {needsTap && (
              // The browser blocked autoplay because this song started itself
              // (a realtime event, not a click) — not because anything is
              // broken.
              <div className="stage-note">Your browser blocked autoplay. Hit play to start it.</div>
            )}
          </div>
        ) : null}

          </div>

          <section className="console-queue">
              <div className="console-head">
                <h2>Up next</h2>
                {queued.length > 0 && (
                  <span>
                    {queued.length} song{queued.length === 1 ? "" : "s"} · about{" "}
                    {Math.max(1, Math.round(queued.reduce((a, q) => a + q.duration_s, 0) / 60))} minutes
                  </span>
                )}
              </div>
              {queued.length === 0 ? (
                <p className="console-nothing">Nobody has queued anything. The room fills this in.</p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                  {queued.map((q, i) => {
                    const by = members.find((m) => m.id === q.added_by);
                    return (
                      <div key={q.id} className="hover-row queue-row">
                        <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, color: "var(--brown)", textAlign: "right" }}>
                          {i + 1}
                        </span>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={q.thumb_url || thumb(q.video_id)} alt="" style={{ width: 50, height: 50, borderRadius: "var(--radius-sm)", objectFit: "cover", border: "1px solid var(--brown)" }} />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: 15, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{q.title}</div>
                          <div style={{ fontSize: 13, color: "var(--brown)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{q.artist}</div>
                        </div>
                        <div className="queue-col-by">
                          <Avatar avatar={by?.avatar} name={by?.display_name ?? "?"} size={26} />
                          <span style={{ fontSize: 13, fontWeight: 600, color: "var(--brown)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {by?.display_name ?? "someone"}
                          </span>
                        </div>
                        <span className="queue-col-dur" style={{ fontSize: 13, fontWeight: 600, color: "var(--brown)", fontVariantNumeric: "tabular-nums" }}>
                          {mmss(q.duration_s)}
                        </span>
                        <button
                          onClick={() => removeFromQueue(room.id, q.id).catch(console.error)}
                          aria-label={`Remove ${q.title} from the queue`}
                          title="Remove from queue"
                          className="icon-remove"
                          style={{ width: 32, height: 32, fontSize: 15, lineHeight: 1 }}
                        >
                          ×
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
          </section>
        </div>
      </main>

      {showStats && (
        <RoomStats
          onClose={() => setShowStats(false)}
          played={played}
          skipped={skipped}
          neinsTonight={neinsTonight}
          members={members}
          ranked={ranked}
          recentActivity={recentActivity}
          scored={scored}
        />
      )}

      {showMembers && <RoomMembers room={room} members={members} onClose={() => setShowMembers(false)} />}

      {showSettings && (
        <SettingsPanel
          roomId={room.id}
          roomName={room.name}
          skipRule={rule}
          ahoyLock={room.ahoy_lock}
          autoFillOn={room.auto_fill}
          onClose={() => setShowSettings(false)}
        />
      )}

      {room.last_verdict && (
        <VerdictOverlay
          verdict={room.last_verdict as "nein" | "ahoy"}
          size="desktop"
          subline={
            room.last_verdict === "ahoy"
              ? `${verdictTallyRef.current?.ahoy ?? ahoy} of ${verdictTallyRef.current?.total ?? total} said keep it. Locked in for the rest of the song.`
              : `${verdictTallyRef.current?.nein ?? nein} of ${verdictTallyRef.current?.total ?? total} said no. Skipping ahead.`
          }
          next={
            room.last_verdict === "nein" && nowPlaying
              ? { title: nowPlaying.title, artist: nowPlaying.artist, thumbUrl: nowPlaying.thumb_url ?? thumb(nowPlaying.video_id) }
              : null
          }
        />
      )}
    </div>
  );
}


function SettingsPanel({
  roomId,
  roomName,
  skipRule,
  ahoyLock,
  autoFillOn,
  onClose,
}: {
  roomId: string;
  roomName: string;
  skipRule: SkipRule;
  ahoyLock: boolean;
  autoFillOn: boolean;
  onClose: () => void;
}) {
  const [name, setName] = useState(roomName);
  const rule = skipRule;
  const [lock, setLock] = useState(ahoyLock);
  const [autoFill, setAutoFill] = useState(autoFillOn);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [handoffUrl, setHandoffUrl] = useState<string | null>(null);
  const [handoffBusy, setHandoffBusy] = useState(false);
  const [handoffError, setHandoffError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const trimmed = name.trim();

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await updateRoomSettings(roomId, rule, lock, autoFill, trimmed);
      onClose();
    } catch (err) {
      console.error(err);
      // The panel used to just stay open on a failure with nothing said. It
      // can refuse a name now, so it has to be able to explain itself.
      setError(err instanceof Error ? err.message : "Couldn't save those settings.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(19,13,1,.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div className="card-thick" style={{ padding: 26, width: "100%", maxWidth: 420, boxShadow: "8px 8px 0 0 var(--yellow)" }}>
        <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 22 }}>Room settings</div>

        <div style={{ marginTop: 20, fontWeight: 700, fontSize: 14, marginBottom: 8 }}>Room name</div>
        <input
          className="field"
          value={name}
          maxLength={MAX_ROOM_NAME}
          onChange={(e) => setName(e.target.value)}
          placeholder="kitchen, deck, road trip"
          aria-label="Room name"
        />
        <div style={{ marginTop: 6, fontSize: 13, color: "var(--brown)" }}>
          Everyone in the room sees this change as soon as you save. The room code
          stays the same, so nobody has to rejoin.
        </div>

        <label style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 10, fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
          <input type="checkbox" checked={lock} onChange={(e) => setLock(e.target.checked)} />
          Ahoy can lock a song in
        </label>
        <div style={{ marginTop: 6, fontSize: 13, color: "var(--brown)" }}>
          Only once {MIN_LOCK_MEMBERS} people have joined. Below that, an Ahoy vote is one or
          two people deciding for the whole room.
        </div>

        <label style={{ marginTop: 18, display: "flex", alignItems: "center", gap: 10, fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
          <input type="checkbox" checked={autoFill} onChange={(e) => setAutoFill(e.target.checked)} />
          Keep playing when the queue runs out
        </label>
        <div style={{ marginTop: 6, fontSize: 13, color: "var(--brown)" }}>
          Puts on a song the room has loved before. Anything anyone adds still goes
          first. This only fills the quiet. Turn it off and the music stops when the
          queue runs out.
        </div>

        {error && (
          <div role="alert" style={{ marginTop: 16, fontSize: 13, fontWeight: 700, color: "var(--red)" }}>
            {error}
          </div>
        )}

        <div style={{ marginTop: 24, display: "flex", gap: 12, justifyContent: "flex-end" }}>
          <button onClick={onClose} className="btn btn-secondary" style={{ padding: "10px 20px", fontSize: 14, border: "2px solid var(--ink)" }}>
            Cancel
          </button>
          <button
            onClick={save}
            disabled={busy || trimmed === ""}
            title={trimmed === "" ? "A room needs a name" : undefined}
            className="btn btn-primary"
            style={{ padding: "10px 20px", fontSize: 14, opacity: trimmed === "" ? 0.5 : 1 }}
          >
            {busy ? "Saving…" : "Save"}
          </button>
        </div>

        <div style={{ marginTop: 24, paddingTop: 20, borderTop: "1px dashed var(--brown)" }}>
          <div style={{ fontWeight: 700, fontSize: 14 }}>Hand the room over</div>
          <div style={{ marginTop: 4, fontSize: 13, color: "var(--brown)", textWrap: "pretty" }}>
            Leaving but the party isn&apos;t? Send this to whoever takes over. The queue
            keeps playing from where it is, and you&apos;ll be sent home.
          </div>

          {handoffUrl ? (
            <>
              <div
                style={{
                  marginTop: 12,
                  padding: "10px 12px",
                  border: "1px solid var(--brown)",
                  borderRadius: "var(--radius-sm)",
                  background: "var(--beige)",
                  fontSize: 12,
                  fontFamily: "ui-monospace, monospace",
                  wordBreak: "break-all",
                }}
              >
                {handoffUrl}
              </div>
              <div style={{ marginTop: 6, fontSize: 12, color: "var(--red)", fontWeight: 700 }}>
                Anyone who opens this takes over the room. It works once. It runs out in 30 minutes.
              </div>
              <div style={{ marginTop: 10, display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(handoffUrl).catch(() => {});
                    setCopiedLink(true);
                  }}
                  className="btn btn-secondary"
                  style={{ padding: "9px 16px", fontSize: 13, border: "2px solid var(--ink)" }}
                >
                  {copiedLink ? "Copied!" : "Copy link"}
                </button>
                <button
                  onClick={async () => {
                    setHandoffBusy(true);
                    try {
                      await cancelHostHandoff(roomId);
                      setHandoffUrl(null);
                      setCopiedLink(false);
                    } catch (err) {
                      setHandoffError(err instanceof Error ? err.message : "Couldn't cancel that link.");
                    } finally {
                      setHandoffBusy(false);
                    }
                  }}
                  disabled={handoffBusy}
                  className="btn btn-secondary"
                  style={{ padding: "9px 16px", fontSize: 13, border: "2px solid var(--ink)" }}
                >
                  Cancel link
                </button>
              </div>
            </>
          ) : (
            <button
              onClick={async () => {
                setHandoffBusy(true);
                setHandoffError(null);
                try {
                  const token = await createHostHandoff(roomId);
                  setHandoffUrl(`${SITE_URL}/handover?token=${token}`);
                } catch (err) {
                  setHandoffError(err instanceof Error ? err.message : "Couldn't create a handover link.");
                } finally {
                  setHandoffBusy(false);
                }
              }}
              disabled={handoffBusy}
              className="btn btn-secondary"
              style={{ marginTop: 12, padding: "10px 18px", fontSize: 14, border: "2px solid var(--ink)" }}
            >
              {handoffBusy ? "Creating…" : "Create handover link"}
            </button>
          )}

          {handoffError && (
            <div role="alert" style={{ marginTop: 8, fontSize: 13, fontWeight: 700, color: "var(--red)" }}>
              {handoffError}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * For a host who no longer has a room to host — usually because they just
 * handed it over, which also removes their membership, so there is no guest
 * view to fall back to either.
 */
function SentHome({ message }: { message: string }) {
  const router = useRouter();
  useEffect(() => {
    const t = setTimeout(() => router.replace("/"), 1600);
    return () => clearTimeout(t);
  }, [router]);
  return (
    <Centered>
      <div style={{ fontWeight: 700, marginBottom: 6 }}>{message}</div>
      <div style={{ color: "var(--brown)", fontSize: 14 }}>Taking you home…</div>
    </Centered>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24, textAlign: "center" }}>
      <div>{children}</div>
    </div>
  );
}

// https://developers.google.com/youtube/iframe_api_reference#onError
function youtubeErrorReason(code: number): string {
  if (code === STALLED)
    return "That video would not start. An ad blocker, or cookies this browser is blocking, is the usual cause.";
  if (code === 101 || code === 150) return "The owner of that video does not allow it to play outside YouTube.";
  if (code === 100) return "That video is private or was removed.";
  if (code === 2) return "That video ID isn't valid.";
  return "That video hit an error on YouTube's end.";
}

/**
 * The anonymous, no-login design means the same person can end up as two
 * distinct members if they join from more than one device or browser, or a
 * stray test session lingers. There is no account identity to dedupe
 * against, so the host gets a manual way to clean that up.
 *
 * It lives behind the faces in the bar rather than in a panel on the main
 * screen: who is in the room is something a host glances at, and removing
 * somebody is something they do once a night at most.
 */
function RoomMembers({ room, members, onClose }: { room: RoomRow; members: MemberRow[]; onClose: () => void }) {
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Removing somebody is not undoable, so the button asks first, and the
  // question expires rather than sitting there armed.
  useEffect(() => {
    if (!confirmId) return;
    const t = setTimeout(() => setConfirmId(null), 3000);
    return () => clearTimeout(t);
  }, [confirmId]);

  async function confirmRemove(member: MemberRow) {
    setBusyId(member.id);
    setError(null);
    try {
      await removeMember(room.id, member.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't remove that person.");
    } finally {
      setBusyId(null);
      setConfirmId(null);
    }
  }

  return (
    <div
      onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(19,13,1,.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="card-thick"
        style={{ padding: 24, width: "100%", maxWidth: 400, maxHeight: "80vh", overflowY: "auto", boxShadow: "8px 8px 0 0 var(--yellow)" }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
          <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 22, flex: 1 }}>In the room</div>
          <button onClick={onClose} className="btn" style={{ flex: "none", padding: "6px 14px", fontSize: 13 }}>
            Done
          </button>
        </div>
        <div style={{ marginTop: 4, fontSize: 13, color: "var(--brown)" }}>
          {members.length === 1 ? "Just you so far." : `${members.length} people, you included.`}
        </div>

        {error && (
          <div role="alert" style={{ marginTop: 10, fontSize: 13, fontWeight: 700, color: "var(--red)" }}>
            {error}
          </div>
        )}

        <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 12 }}>
          {members.map((m) => {
            const confirming = confirmId === m.id;
            return (
              <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 11 }}>
                <Avatar avatar={m.avatar} name={m.display_name} size={34} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {m.display_name}
                    {m.is_host && (
                      <span className="arko-tag" style={{ marginLeft: 8, padding: "1px 8px", fontSize: 11 }}>
                        host
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--brown)" }}>
                    {m.songs_added === 1 ? "1 song added" : `${m.songs_added} songs added`}
                  </div>
                </div>
                {!m.is_host &&
                  (confirming ? (
                    <button
                      onClick={() => confirmRemove(m)}
                      disabled={busyId === m.id}
                      className="btn"
                      style={{ flex: "none", padding: "7px 13px", fontSize: 12, background: "var(--red)", color: "var(--paper)" }}
                    >
                      {busyId === m.id ? "Removing…" : "Sure?"}
                    </button>
                  ) : (
                    <button
                      onClick={() => setConfirmId(m.id)}
                      aria-label={`Remove ${m.display_name} from the room`}
                      title="Remove from the room"
                      className="icon-remove"
                      style={{ flex: "none", width: 30, height: 30, fontSize: 15, lineHeight: 1 }}
                    >
                      ×
                    </button>
                  ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}


/**
 * How the night has gone, behind a button.
 *
 * It used to sit on the main screen: a feed of "X queued Y, just now" six
 * rows deep, next to three counters that read zero for the first half hour.
 * None of it is what a host is watching, and all of it was pushing the song
 * and the queue down the page. It is still here for anyone who wants it,
 * one click away.
 */
function RoomStats({
  onClose,
  played,
  skipped,
  neinsTonight,
  members,
  ranked,
  recentActivity,
  scored,
}: {
  onClose: () => void;
  played: number;
  skipped: number;
  neinsTonight: number;
  members: MemberRow[];
  ranked: MemberRow[];
  recentActivity: QueueItemRow[];
  scored: boolean;
}) {
  return (
    <div
      onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(19,13,1,.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="card-thick"
        style={{ padding: 24, width: "100%", maxWidth: 460, maxHeight: "82vh", overflowY: "auto", boxShadow: "8px 8px 0 0 var(--yellow)" }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
          <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 22, flex: 1 }}>How it is going</div>
          <button onClick={onClose} className="btn" style={{ flex: "none", padding: "6px 14px", fontSize: 13 }}>
            Done
          </button>
        </div>

        <p className="console-trivia" style={{ margin: "10px 0 22px", textAlign: "left" }}>
          {played} played <span>·</span> {skipped} skipped <span>·</span> {neinsTonight} Neins tonight
        </p>

                <div className="console-head">
                  <h2>What the room is doing</h2>
                </div>
                {recentActivity.length === 0 ? (
                  <p className="console-nothing">Quiet so far.</p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
                    {recentActivity.map((q) => {
                      const by = members.find((m) => m.id === q.added_by);
                      const verb = q.status === "played" ? "survived" : q.status === "skipped" ? "got voted off" : "queued";
                      return (
                        <div key={q.id} style={{ display: "flex", gap: 11, alignItems: "flex-start" }}>
                          <Avatar avatar={by?.avatar} name={by?.display_name ?? "?"} size={28} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 14, textWrap: "pretty" }}>
                              {q.status === "queued" ? (
                                <>
                                  <strong>{by?.display_name ?? "someone"}</strong> queued {q.title}
                                </>
                              ) : (
                                <>
                                  {q.title} <strong>{verb}</strong>
                                </>
                              )}
                            </div>
                            <div style={{ fontSize: 12, color: "var(--brown)" }}>{relativeTime(q.created_at)}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {scored && (
                  <>
                    <div className="console-head" style={{ marginTop: 26 }}>
                      <h2>Best taste</h2>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                      {ranked.slice(0, 5).map((m, i) => (
                        <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 11 }}>
                          <span style={{ width: 14, fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 13, color: "var(--brown)", flex: "none" }}>{i + 1}</span>
                          <Avatar avatar={m.avatar} name={m.display_name} size={28} />
                          <span style={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {m.display_name}
                          </span>
                          <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, flex: "none" }}>{m.points + m.points_spent}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
      </div>
    </div>
  );
}
