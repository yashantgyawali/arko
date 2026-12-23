import { TitleIcon } from "@/components/TitleIcon";

/**
 * Each mark with the size it wants, relative to the notes it stands in for.
 * Matched by height a sleigh reads as the smaller of the two, because it is
 * a long low shape where the notes are a tall clustered one, and a pair of
 * antlers is wider still.
 */
const DECEMBER = [
  { name: "sleigh", scale: 1.35 },
  { name: "reindeer", scale: 1.3 },
  { name: "snowman", scale: 1.15 },
  { name: "gift", scale: 1.2 },
] as const;

/** Same hash the awards use. Stable, so a song keeps its own mark for as
 *  long as it plays and the host's stage and every guest's phone all show
 *  the same one. */
function pick(key: string) {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return DECEMBER[h % DECEMBER.length];
}

/**
 * What rides along the song's progress: notes most of the year, and through
 * December a sleigh, a pair of antlers, a snowman or a gift.
 *
 * Which one is settled by the song rather than at random, so it holds still
 * for the length of the song and the host's stage and every guest's phone
 * all show the same thing.
 *
 * Both the notes and the festive mark are drawn, and the stylesheet shows
 * whichever is in season. Same arrangement the logo uses, and for the same
 * reason: the season is settled on the client, so a component that read the
 * date itself could not be called from a server one.
 */
export function TrackHead({ size, songKey }: { size: number; songKey: string }) {
  const mark = pick(songKey);
  return (
    <>
      <span className="head-notes">
        <TitleIcon name="musical-notes" color="var(--yellow)" size={size} />
      </span>
      <span className="head-festive">
        <TitleIcon name={mark.name} color="var(--yellow)" size={Math.round(size * mark.scale)} />
      </span>
    </>
  );
}
