"use client";

import { useRoomContext } from "@/lib/room-context";
import { useLyrics } from "@/lib/use-lyrics";

/** What a line is assumed to last when it is the last one and nothing
 *  follows it to measure against. */
const TAIL_S = 4;

/**
 * The words, over the video, filling in as they are sung.
 *
 * The fill is a CSS animation rather than a ticker. Timings come a line at a
 * time, not a word at a time, so there is nothing to follow at sixty frames
 * a second: the line's length is known the moment it lights up, and a wipe
 * of exactly that length says the same thing for none of the cost. It is
 * keyed on the line index so each new line starts its own animation, and it
 * holds wherever it is while the room is paused.
 *
 * Only ever shown for timed lyrics. Untimed words would have to be spread
 * evenly across the song to fill at all, which looks convincingly right and
 * is wrong, and a karaoke screen that lies is worse than no karaoke screen.
 */
export function Karaoke() {
  const { room, nowPlaying, isPaused } = useRoomContext();
  const { status, lines, index } = useLyrics(nowPlaying, room?.started_at ?? null);

  if (!nowPlaying || status !== "synced" || lines.length === 0) return null;

  // Before the first line lands there is nothing lit yet, so show what is
  // coming instead of an empty band at the foot of the video.
  const waiting = index < 0;
  const line = waiting ? lines[0] : lines[index];
  if (!line) return null;

  const next = lines[(waiting ? 0 : index) + 1]?.text ?? "";
  const prev = waiting ? "" : (lines[index - 1]?.text ?? "");
  const runs = (lines[index + 1]?.t ?? line.t + TAIL_S) - line.t;

  return (
    <div className="karaoke" aria-hidden="true">
      <div className="karaoke-side">{prev}</div>
      <div className="karaoke-line">
        <span className="karaoke-ghost">{line.text}</span>
        {!waiting && (
          <span
            // Remounts on every line, which is what starts the wipe over.
            key={index}
            className="karaoke-fill"
            style={{
              animationDuration: `${Math.max(0.4, runs)}s`,
              animationPlayState: isPaused ? "paused" : "running",
            }}
          >
            {line.text}
          </span>
        )}
      </div>
      <div className="karaoke-side">{next}</div>
    </div>
  );
}
