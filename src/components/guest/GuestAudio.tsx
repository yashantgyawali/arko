"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useRoomContext } from "@/lib/room-context";
import { useYouTubePlayer } from "@/lib/use-youtube-player";

/** Past this far from the room, a device is pulled back into line. Under it,
 *  seeking would be more disruptive than the gap it closes. */
const DRIFT_S = 2;
/** Long enough for a seek to settle before the next reading is believed. */
const NUDGE_GAP_MS = 4000;

type GuestAudioState = {
  /** The host has handed this person the sound and there is a song to play. */
  available: boolean;
  listening: boolean;
  /** Autoplay was blocked, or the player never showed up. */
  stuck: boolean;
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
  const { room, myMember, nowPlaying, isPaused, elapsedS } = useRoomContext();
  const canListen = !!myMember?.can_listen;
  const [listening, setListening] = useState(false);
  // Which song failed, rather than a bare flag. A new song is not stuck just
  // because the one before it was, and this way nothing has to reach in and
  // clear it when the queue moves on.
  const [failedFor, setFailedFor] = useState<string | null>(null);

  // Kept out of the effects' deps on purpose. The position is read at the
  // moment it is needed; as a dependency it would reload the song every time
  // the clock ticked.
  const elapsedRef = useRef(elapsedS);
  useEffect(() => {
    elapsedRef.current = elapsedS;
  }, [elapsedS]);

  const { containerRef, loadVideo, play, stop, resume, seekTo, currentTime, needsTap } =
    useYouTubePlayer(
      // The host's player ends the song and moves the queue on. A guest's
      // copy reaching the end is not an event the room should hear about.
      () => {},
      // The hook keeps the latest callback, so this closes over the song that
      // was actually loaded when it went wrong.
      () => setFailedFor(nowPlaying?.video_id ?? null),
    );

  const videoId = nowPlaying?.video_id ?? null;
  const duration = nowPlaying?.duration_s ?? 0;
  const failed = !!videoId && failedFor === videoId;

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
    const want = elapsedRef.current;
    if (!Number.isFinite(want) || want <= 0) return 0;
    if (duration > 0 && want >= duration - 2) return 0;
    return Math.floor(want);
  }, [duration]);

  // The host can take the sound back mid-song, and the whole thing has to go
  // quiet when they do.
  useEffect(() => {
    if (!canListen && listening) {
      setListening(false);
      stop();
    }
  }, [canListen, listening, stop]);

  // Each song, this one and every one after it, picked up wherever the room
  // already is. Same player throughout, so the sound carries over.
  useEffect(() => {
    if (!listening || !videoId) return;
    loadVideo(videoId, joinAt());
  }, [listening, videoId, loadVideo, joinAt]);

  // Follow the host's pause. Coming back, the song is reloaded at the room's
  // position rather than resumed: a pause of any length would otherwise
  // leave this device trailing the room by exactly that long.
  const wasPaused = useRef(isPaused);
  useEffect(() => {
    if (!listening || !videoId) return;
    const changed = wasPaused.current !== isPaused;
    wasPaused.current = isPaused;
    if (!changed) return;
    if (isPaused) stop();
    else loadVideo(videoId, joinAt());
  }, [isPaused, listening, videoId, stop, loadVideo, joinAt]);

  /**
   * Keeps this device level with the room for as long as it is playing.
   *
   * A start position on its own was never going to be enough. It is read
   * when the song is asked for, but on a cold tap the API script still has
   * to be fetched and the player built before a note comes out, and by then
   * the room has moved on by however long that took. A device that joins
   * late stays late, and a player that ignored the start position altogether
   * sits at the top of the song with nothing to pull it back.
   *
   * So the room's clock is the truth and this checks itself against it.
   * Close enough is left alone; anything further off is pulled into line.
   * Nothing is ever sent the other way: the room does not follow a guest.
   */
  const lastNudge = useRef(0);
  useEffect(() => {
    if (!listening || !videoId || isPaused) return;
    const check = () => {
      const at = currentTime();
      if (at === null) return;
      const want = joinAt();
      if (want <= 0) return;
      if (Math.abs(at - want) <= DRIFT_S) return;
      // A seek takes a moment to settle, and reading again before it has
      // would see the old position and ask for another one.
      const now = Date.now();
      if (now - lastNudge.current < NUDGE_GAP_MS) return;
      lastNudge.current = now;
      seekTo(want);
    };
    const id = setInterval(check, 2500);
    return () => clearInterval(id);
  }, [listening, videoId, isPaused, currentTime, seekTo, joinAt]);

  const toggle = useCallback(() => {
    setFailedFor(null);
    setListening((on) => {
      if (on) stop();
      return !on;
    });
  }, [stop]);

  const retry = useCallback(() => {
    setFailedFor(null);
    if (videoId) loadVideo(videoId, joinAt());
    resume();
    play();
  }, [videoId, loadVideo, resume, play, joinAt]);

  const value: GuestAudioState = {
    available: !!room && !!nowPlaying && canListen,
    listening,
    stuck: listening && (needsTap || failed),
    toggle,
    retry,
  };

  return (
    <GuestAudioCtx.Provider value={value}>
      {children}
      {listening && (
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
  const { available, stuck, retry } = useGuestAudioState();
  if (!available || !stuck) return null;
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
