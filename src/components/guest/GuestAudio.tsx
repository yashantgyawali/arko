"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRoomContext } from "@/lib/room-context";
import { useYouTubePlayer } from "@/lib/use-youtube-player";

/**
 * The song on a guest's own device, once the host has handed them the sound.
 *
 * The room is meant to be one set of speakers with everybody around it, so
 * this is off until the host turns it on for somebody, and even then it
 * waits for a tap: nothing starts playing out of a pocket on its own.
 *
 * It never drives anything. The host's player is still the one that stamps
 * audio_started_at and moves the queue on; this one only follows, seeking to
 * wherever the room already is.
 *
 * A hook rather than one component because its two halves live in different
 * corners of the screen: the player sits in the artwork panel, and the
 * switch belongs in the row of tools in its top corner.
 */
export function useGuestAudio() {
  const { room, myMember, nowPlaying, isPaused, elapsedS } = useRoomContext();
  const canListen = !!myMember?.can_listen;
  const [listening, setListening] = useState(false);
  // Which song failed, rather than a bare flag. A new song is not stuck just
  // because the one before it was, and this way nothing has to reach in and
  // clear it when the queue moves on.
  const [failedFor, setFailedFor] = useState<string | null>(null);

  // Kept out of the effects' deps on purpose. The seek position is read at
  // the moment a song loads; as a dependency it would reload the video every
  // time the clock ticked.
  const elapsedRef = useRef(elapsedS);
  useEffect(() => {
    elapsedRef.current = elapsedS;
  }, [elapsedS]);

  const { containerRef, loadVideo, play, stop, resume, needsTap } = useYouTubePlayer(
    // The host's player ends the song and moves the queue on. A guest's copy
    // reaching the end is not an event the room should hear about.
    () => {},
    // The hook keeps the latest callback, so this closes over the song that
    // was actually loaded when it went wrong.
    () => setFailedFor(nowPlaying?.video_id ?? null),
  );

  const videoId = nowPlaying?.video_id ?? null;
  const failed = !!videoId && failedFor === videoId;

  // The host can take the sound back mid-song, and the whole thing has to go
  // quiet when they do.
  useEffect(() => {
    if (!canListen && listening) {
      setListening(false);
      stop();
    }
  }, [canListen, listening, stop]);

  // Each new song picks up wherever the room already is, not at 0:00.
  useEffect(() => {
    if (!listening || !videoId) return;
    loadVideo(videoId, Math.floor(elapsedRef.current));
  }, [listening, videoId, loadVideo]);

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
    else loadVideo(videoId, Math.floor(elapsedRef.current));
  }, [isPaused, listening, videoId, stop, loadVideo]);

  const toggle = useCallback(() => {
    setFailedFor(null);
    setListening((on) => {
      if (on) stop();
      return !on;
    });
  }, [stop]);

  const retry = useCallback(() => {
    setFailedFor(null);
    if (videoId) loadVideo(videoId, Math.floor(elapsedRef.current));
    resume();
    play();
  }, [videoId, loadVideo, resume, play]);

  return {
    /** The host has handed this person the sound. */
    available: !!room && !!nowPlaying && canListen,
    listening,
    toggle,
    containerRef,
    /** Autoplay was blocked, or the player never showed up. */
    stuck: listening && (needsTap || failed),
    retry,
  };
}

/** The player. Nothing to look at: it is the sound and nothing else, laid
 *  over the artwork rather than replacing it. */
export function GuestAudioLayer({
  containerRef,
}: {
  containerRef: (node: HTMLDivElement | null) => void;
}) {
  return (
    <div className="guest-audio">
      <div ref={containerRef} />
    </div>
  );
}

/** The switch, for the row of tools in the artwork's top corner. */
export function GuestAudioKey({ listening, onToggle }: { listening: boolean; onToggle: () => void }) {
  return (
    <button
      className={listening ? "np-tool np-tool-ear is-on" : "np-tool np-tool-ear"}
      onClick={onToggle}
      aria-pressed={listening}
      aria-label={listening ? "Stop playing the song on this device" : "Play the song on this device"}
      title={listening ? "Mute it here" : "Unmute — headphones on"}
    >
      <SpeakerIcon on={listening} />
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
