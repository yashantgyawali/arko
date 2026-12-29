"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { songElapsedS } from "@/lib/format";
import { useRoomContext } from "@/lib/room-context";
import { useYouTubePlayer } from "@/lib/use-youtube-player";

/**
 * A song the room has only just started is played from the top rather than
 * joined a few seconds in.
 *
 * Word that the queue has moved on takes a moment to arrive, so by the time
 * a device knows about a new song the room is already seconds into it.
 * Seeking to meet it there is sound on paper and horrible in practice: you
 * lose the opening of every single song.
 */
const FRESH_S = 10;
/**
 * Near enough to the end of a song that the room moving on means that song
 * finished, rather than somebody cutting it short.
 *
 * Anything closer to the end than this is allowed to play out; anything
 * further off is a skip, and a skipped song stops at once, since the room
 * has just said it does not want to hear it.
 */
const FINISH_S = 30;
/** If the end never arrives, the next song starts anyway this long after it
 *  was due. Only a stalled or silenced player should ever reach this. */
const END_GRACE_MS = 6000;
/**
 * How far below the asked-for point still counts as having arrived there.
 * Generous, because a player that is still buffering sits exactly on the
 * point it was given, and one that dropped the request sits near zero.
 */
const SEEK_SLOP_S = 5;

type GuestAudioState = {
  /** The host has handed this person the sound and there is a song to play. */
  available: boolean;
  listening: boolean;
  /** Autoplay was blocked, or the player never showed up. */
  stuck: boolean;
  /**
   * Asked for a tap, got one, and still nothing is playing.
   *
   * A tap answers the ordinary case, which is a phone refusing to start
   * sound nobody asked for. When it does not, the song is not being
   * blocked by the phone but by the browser: hardened ones, and ad
   * blockers, stop the player loading at all, and YouTube draws its own
   * error inside a frame we cannot see into and tells us nothing. Asking
   * for a second tap would be asking for something that cannot work.
   */
  blocked: boolean;
  toggle: () => void;
  retry: () => void;
};

const GuestAudioCtx = createContext<GuestAudioState | null>(null);

/**
 * The song on a guest's own device, once the host has handed them the sound.
 *
 * The room is meant to be one set of speakers with everybody around it, so
 * this is off until the host turns it on for somebody, and even then it
 * waits for a tap: nothing starts playing out of a pocket on its own.
 *
 * It never drives anything. The host's player is still the one that stamps
 * audio_started_at and moves the queue on; this one only follows.
 *
 * It belongs this high up, above the tabs, because the player must outlive
 * everything on screen. A browser only lets a page make a noise off the back
 * of a real tap, and that permission belongs to the player that was built
 * when the tap happened. Tear that player down between songs, or when
 * somebody wanders over to the queue for a moment, and the one built in its
 * place has no tap behind it: it comes back silent, with nothing on screen
 * to say why. So one player is built when the sound is switched on and kept
 * until it is switched off, and songs are handed to it as they come.
 */
export function GuestAudioProvider({ children }: { children: React.ReactNode }) {
  const { room, myMember, nowPlaying, isPaused, reportListening } = useRoomContext();
  const canListen = !!myMember?.can_listen;

  /**
   * What is loaded, what is waiting, and the fallback for an end that never
   * comes. Declared above the player because the player's own end handler
   * reaches back through them.
   */
  const loadedRef = useRef<{ id: string; duration: number } | null>(null);
  const pendingRef = useRef<string | null>(null);
  const endTimerRef = useRef<number | null>(null);
  const playFromRef = useRef<((id: string, fromTop?: boolean) => void) | null>(null);
  const [listening, setListening] = useState(false);
  // The host granted the sound; whether it is actually on is this, and only
  // this device knows it. Say so, so the host is not left guessing.
  useEffect(() => {
    reportListening(listening);
  }, [listening, reportListening]);
  // Which song failed, rather than a bare flag. A new song is not stuck just
  // because the one before it was, and this way nothing has to reach in and
  // clear it when the queue moves on.
  const [failedFor, setFailedFor] = useState<string | null>(null);

  const { containerRef, loadVideo, play, stop, resume, seekTo, currentTime, needsTap } =
    useYouTubePlayer(
      // The host's player is the one that moves the queue on; a guest's copy
      // reaching the end is not an event the room should hear about. It is
      // the cue to pick up whatever the room went on to while this was
      // finishing.
      () => {
        const next = pendingRef.current;
        if (!next) return;
        pendingRef.current = null;
        if (endTimerRef.current !== null) {
          clearTimeout(endTimerRef.current);
          endTimerRef.current = null;
        }
        playFromRef.current?.(next, true);
      },
      // The hook keeps the latest callback, so this closes over the song that
      // was actually loaded when it went wrong.
      () => setFailedFor(nowPlaying?.video_id ?? null),
    );

  const videoId = nowPlaying?.video_id ?? null;
  const duration = nowPlaying?.duration_s ?? 0;
  const failed = !!videoId && failedFor === videoId;

  /**
   * The playing song's timings, pulled out as plain values.
   *
   * Not the row itself, which looks far less settled than it is: it is found
   * afresh out of a new queue array on every realtime message the room gets,
   * so in a room where people are voting and adding things it is a different
   * object every few seconds while being the same song throughout. Anything
   * keyed on it inherits that churn.
   */
  const startedAt = nowPlaying?.audio_started_at ?? null;
  const songPausedAt = nowPlaying?.paused_at ?? null;
  const pausedMs = nowPlaying?.paused_ms ?? 0;
  const roomStartedAt = room?.started_at ?? null;

  /**
   * Where the room is, as a point this song actually has.
   *
   * A room clock is only as good as the timestamp behind it, and a song that
   * has only just been handed over can still be read against the one before
   * it. A start position out past the end of a song is one YouTube quietly
   * ignores, which is how a song that should have joined late instead plays
   * from the top. Better to start at the beginning on purpose.
   */
  const joinAt = useCallback(() => {
    if (!startedAt && !roomStartedAt) return 0;
    // Worked out from this song's own timestamps every time it is asked for,
    // rather than read off the ticking clock the screen uses. That clock is
    // state, and state is a render behind: on the render where the queue
    // moves on it is still counting the song before, so a brand new song was
    // being joined at the last one's position. Far enough through a short
    // song, that lands past the end, which YouTube ignores by starting from
    // the top. Both complaints, one stale number.
    const want = songElapsedS(
      { audio_started_at: startedAt, paused_at: songPausedAt, paused_ms: pausedMs },
      roomStartedAt,
    );
    if (!Number.isFinite(want) || want <= 0) return 0;
    // Only just started: play it from the top. See FRESH_S.
    if (want < FRESH_S) return 0;
    if (duration > 0 && want >= duration - 2) return 0;
    return Math.floor(want);
  }, [startedAt, songPausedAt, pausedMs, roomStartedAt, duration]);

  /**
   * Start a song, then make sure it actually started where it was told to.
   *
   * YouTube drops a start position it does not care for without a word, and
   * plays from the top instead, which on a song the room is minutes into is
   * not a small mistake. There is no reply to read, so the only way to know
   * is to look: twice, far enough apart to let a slow load get going.
   *
   * Only the asked-for point is checked, never the room's clock. A device
   * that is simply trailing, because a load took a while or the song began
   * before word of it arrived, is where it is meant to be and is left alone.
   * Chasing those seconds would skip over the audio it was trying to catch.
   */
  const verifiers = useRef<number[]>([]);
  const clearVerifiers = useCallback(() => {
    verifiers.current.forEach((t) => clearTimeout(t));
    verifiers.current = [];
    pendingRef.current = null;
    if (endTimerRef.current !== null) {
      clearTimeout(endTimerRef.current);
      endTimerRef.current = null;
    }
  }, []);

  const playFrom = useCallback(
    (id: string, fromTop = false) => {
      clearVerifiers();
      const want = fromTop ? 0 : joinAt();
      loadedRef.current = { id, duration };
      loadVideo(id, want);
      if (want <= 0) return;
      verifiers.current = [2500, 6000].map((ms) =>
        window.setTimeout(() => {
          const at = currentTime();
          if (at === null || at >= want - SEEK_SLOP_S) return;
          // It was ignored. Aim at where the room is now, not where it was.
          seekTo(joinAt());
        }, ms),
      );
    },
    [clearVerifiers, joinAt, loadVideo, currentTime, seekTo, duration],
  );

  useEffect(() => clearVerifiers, [clearVerifiers]);

  // The host can take the sound back mid-song, and the whole thing has to go
  // quiet when they do.
  useEffect(() => {
    if (!canListen && listening) {
      setListening(false);
      clearVerifiers();
      stop();
    }
  }, [canListen, listening, stop, clearVerifiers]);

  /**
   * Each song, this one and every one after it. Same player throughout, so
   * the sound carries over.
   *
   * Starting one is reached through a ref so that only a real change of song
   * can do it. As a dependency it would be a new function every time
   * anything at all happened in the room, and each one would reload the song
   * over the top of itself: a hitch in the audio every time somebody voted.
   *
   * A song that is nearly over is allowed to finish before the next one
   * begins. Nobody listening on headphones is in the room the speakers are
   * in, so being a few seconds behind costs nothing, while having the last
   * seconds of every song clipped off is the thing you notice. The lag does
   * not pile up either: each song still runs its full length, so whatever it
   * is after the first song, it stays.
   *
   * A song cut short is a different matter. The room has just said it does
   * not want to hear it, so it stops where it is.
   */
  useEffect(() => {
    playFromRef.current = playFrom;
  }, [playFrom]);

  useEffect(() => {
    if (!listening || !videoId) return;
    const start = () => playFromRef.current?.(videoId);
    const loaded = loadedRef.current;

    if (!loaded || loaded.id === videoId) {
      start();
      return;
    }

    const at = currentTime();
    const left = at === null ? null : loaded.duration - at;
    if (left === null || left <= 0 || left > FINISH_S) {
      // Cut short, or no idea where it is. Switch now.
      pendingRef.current = null;
      start();
      return;
    }

    // Let it play out. The player's own end is what starts the next one;
    // this is only here for an end that never arrives.
    pendingRef.current = videoId;
    endTimerRef.current = window.setTimeout(() => {
      endTimerRef.current = null;
      if (pendingRef.current !== videoId) return;
      pendingRef.current = null;
      playFromRef.current?.(videoId, true);
    }, left * 1000 + END_GRACE_MS);

    return () => {
      if (endTimerRef.current !== null) {
        clearTimeout(endTimerRef.current);
        endTimerRef.current = null;
      }
    };
  }, [listening, videoId, currentTime]);

  // Follow the host's pause. Coming back, the song is reloaded at the room's
  // position rather than resumed: a pause of any length would otherwise
  // leave this device trailing the room by exactly that long.
  const wasPaused = useRef(isPaused);
  useEffect(() => {
    if (!listening || !videoId) return;
    const changed = wasPaused.current !== isPaused;
    wasPaused.current = isPaused;
    if (!changed) return;
    if (isPaused) {
      clearVerifiers();
      stop();
    } else {
      playFromRef.current?.(videoId);
    }
  }, [isPaused, listening, videoId, stop, clearVerifiers]);


  // Which song this person has already given the tap we asked for. Held as
  // the song rather than a flag so a new one starts fresh on its own,
  // without an effect to clear it: a new song is a new chance for the
  // player to come good.
  const [tappedFor, setTappedFor] = useState<string | null>(null);

  const toggle = useCallback(() => {
    setFailedFor(null);
    setTappedFor(null);
    setListening((on) => {
      if (on) {
        clearVerifiers();
        stop();
      }
      return !on;
    });
  }, [stop, clearVerifiers]);

  const retry = useCallback(() => {
    setTappedFor(videoId);
    setFailedFor(null);
    if (videoId) playFrom(videoId);
    resume();
    play();
  }, [videoId, playFrom, resume, play]);

  const value: GuestAudioState = {
    available: !!room && !!nowPlaying && canListen,
    listening,
    stuck: listening && (needsTap || failed),
    blocked: listening && !!videoId && tappedFor === videoId && (needsTap || failed),
    toggle,
    retry,
  };

  return (
    <GuestAudioCtx.Provider value={value}>
      {children}
      {canListen && (
        /**
         * Built as soon as the sound is granted, not when it is switched on.
         *
         * A browser only lets a page start audio off the back of a tap, and
         * it holds that permission open for a few seconds. This used to be
         * built by the tap itself, and the first build is the slow one: the
         * YouTube script has to be fetched and the player assembled before
         * anything can be asked to play. On a phone on a slow line that took
         * longer than the few seconds the tap was worth, so the request to
         * play arrived after the permission had lapsed and was refused in
         * silence. Switching off and on again worked because the second
         * build had the script already and came in under the wire. That is
         * the mute-and-unmute everybody learned to do.
         *
         * Built up front it is sitting ready and empty, playing nothing,
         * and the tap only has to say go.
         */
        <div className="guest-audio" aria-hidden="true">
          <div ref={containerRef} />
        </div>
      )}
    </GuestAudioCtx.Provider>
  );
}

function useGuestAudioState(): GuestAudioState {
  return (
    useContext(GuestAudioCtx) ?? {
      available: false,
      listening: false,
      stuck: false,
      blocked: false,
      toggle: () => {},
      retry: () => {},
    }
  );
}

/** The switch, for the row of tools in the artwork's top corner. */
export function GuestAudioKey() {
  const { available, listening, toggle } = useGuestAudioState();
  if (!available) return null;
  return (
    <button
      className={listening ? "np-tool np-tool-ear is-on" : "np-tool np-tool-ear"}
      onClick={toggle}
      aria-pressed={listening}
      aria-label={listening ? "Stop playing the song on this device" : "Play the song on this device"}
      title={listening ? "Mute it here" : "Unmute — headphones on"}
    >
      <SpeakerIcon on={listening} />
    </button>
  );
}

/** Shown only when the browser held the sound back and wants a real tap. */
export function GuestAudioNudge() {
  const { available, stuck, blocked, retry } = useGuestAudioState();
  if (!available || !stuck) return null;
  if (blocked) {
    // Not a button. There is nothing left for a tap to do here, and one
    // that does nothing is worse than a sentence that explains itself.
    return (
      <div className="guest-audio-nudge is-blocked" role="status">
        Your browser is blocking YouTube.
        <span>Turn tracking protection off for this site, or open it in another browser.</span>
      </div>
    );
  }
  return (
    <button className="guest-audio-nudge" onClick={retry}>
      Tap to hear it
    </button>
  );
}

function SpeakerIcon({ on }: { on: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
      {on ? (
        <>
          <path d="M16 9.2a4 4 0 0 1 0 5.6" />
          <path d="M18.7 6.5a7.8 7.8 0 0 1 0 11" />
        </>
      ) : (
        <path d="M16.5 9.5l5 5m0-5l-5 5" />
      )}
    </svg>
  );
}
