"use client";

import { useRoomContext } from "@/lib/room-context";
import { useLyrics } from "@/lib/use-lyrics";

/**
 * The words of the song playing, over the video.
 *
 * Three lines: the one being sung, and its neighbours dimmed for context.
 * The line changes when the song reaches it and that is all it does. An
 * earlier version wiped a bright copy across the line in time with the
 * vocal, which needed the clock to be right to the tenth of a second and
 * looked broken whenever it was not.
 */
export function Karaoke() {
  const { room, nowPlaying } = useRoomContext();
  const { status, lines, index } = useLyrics(nowPlaying, room?.started_at ?? null);

  if (!nowPlaying || status !== "synced" || lines.length === 0) return null;

  // Before the first line comes round, show it waiting rather than a gap.
  const at = index < 0 ? 0 : index;
  const line = lines[at];
  if (!line) return null;

  return (
    <div className="karaoke" aria-hidden="true">
      <div className="karaoke-side">{at > 0 ? lines[at - 1].text : ""}</div>
      <div className={index < 0 ? "karaoke-line karaoke-waiting" : "karaoke-line"}>
        {line.text}
      </div>
      <div className="karaoke-side">{lines[at + 1]?.text ?? ""}</div>
    </div>
  );
}
