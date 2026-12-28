import { createAvatar } from "@dicebear/core";
import { croodlesNeutral, loreleiNeutral, notionistsNeutral } from "@dicebear/collection";
import { avatarFromName, parseAvatar } from "@/lib/avatar";

/**
 * Three sets, not one.
 *
 * All three are drawn as line work rather than solid shapes, so they read as
 * one family even though three different people drew them. Which one a face
 * comes from is decided by the first number in its seed, which means no
 * avatar already stored has to change for this.
 *
 * notionistsNeutral and loreleiNeutral are public domain. croodlesNeutral is
 * CC BY 4.0, credited in the footer on the landing page.
 */
/**
 * The colours a face sits on.
 *
 * All of them tinted rather than saturated, on purpose. These sets are black
 * line work and nothing else: no fills, no outlines of their own, so the
 * colour behind a face is the only thing a nose or a pair of glasses has to
 * stand out against. Every one of these clears ten to one against the ink,
 * where the old saturated set got as low as five.
 *
 * They also have to stay off the page itself, which is beige, or a circle
 * disappears into the background. That is the other end of the squeeze, and
 * it is why none of them goes paler than this.
 */
const BACKGROUNDS = [
  "ffb3a7", // blush
  "ffc98a", // apricot
  "fad04b", // butter
  "c2e35f", // lime
  "8ce3d8", // mint
  "a6d4f7", // sky
  "cfb2fa", // lilac
  "ffb5d6", // candy
];

/**
 * Drawing the same seed twice is wasted work, and a scoreboard redraws on
 * every realtime tick. Capped so a long night cannot grow it without end.
 */
const drawn = new Map<string, string>();
const MAX_CACHED = 400;

function svgFor(seed: string): string {
  const hit = drawn.get(seed);
  if (hit) return hit;

  // The three sets' option types do not unify, so each gets its own call.
  // Everything passed is the same: arko's colours behind the line work, and
  // a circle, which is the one thing all three have in common and the thing
  // that stops a scoreboard looking like three different apps.
  const opts = {
    seed,
    backgroundColor: BACKGROUNDS,
    backgroundType: ["solid" as const],
    radius: 50,
    scale: 78,
  };
  const which = (parseInt(seed.split(".")[0], 10) || 0) % 3;
  const raw = (
    which === 0
      ? createAvatar(notionistsNeutral, opts)
      : which === 1
        ? createAvatar(croodlesNeutral, opts)
        : createAvatar(loreleiNeutral, opts)
  ).toString();

  /**
   * Every set names its mask `viewboxMask`, the same id each time, and each
   * face carries its own copy. Put two on a page and the ids collide: a
   * browser resolves `url(#viewboxMask)` to the first one in the document,
   * so every face after the first is cut out by the first one's mask.
   *
   * The masks are not interchangeable. Each is a rounded square the size of
   * its own set's viewBox, and the three sets do not agree on that size:
   * 560, 128 and 600. Two of them are close enough that swapping them shows
   * nothing, but a 128-unit face wearing a 560-unit mask has that mask's
   * corner sweeping clear across it, and comes out as a wedge with a curved
   * side and no face in it. Which face breaks depends on what order they
   * happen to be in, so it looks intermittent and follows nobody.
   *
   * The seed makes it unique: same face, same id, every render.
   */
  const svg = raw.replaceAll("viewboxMask", `arko-mask-${seed.replaceAll(".", "-")}`);

  if (drawn.size >= MAX_CACHED) drawn.clear();
  drawn.set(seed, svg);
  return svg;
}

/**
 * How long this face takes to sway, and how far into that sway it already
 * is. Both come off the seed, so a face keeps its own rhythm between
 * renders, and a column of them never falls into step.
 */
function idleTiming(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 997;
  return {
    "--idle-dur": `${5.5 + (h % 25) * 0.1}s`,
    // Negative, so every face is already part-way through on the first
    // frame. Starting them all at zero is what makes a page pulse.
    "--idle-delay": `${-((h % 59) * 0.1).toFixed(1)}s`,
  } as React.CSSProperties;
}

/**
 * Somebody's face.
 *
 * Takes the stored string rather than parsed parts so every call site can
 * hand over a member row untouched. A row with no avatar, which is everyone
 * who joined before this existed, gets one derived from their name.
 */
export function Avatar({
  avatar,
  name,
  size = 38,
}: {
  avatar?: string | null;
  name: string;
  size?: number;
  /** Kept so older call sites still type-check. The sets have no props. */
  showProp?: boolean;
}) {
  const seed = (parseAvatar(avatar) ?? avatarFromName(name)).seed;

  return (
    <span
      role="img"
      aria-label={name}
      className="face-idle"
      style={{
        display: "block",
        flex: "none",
        width: size,
        height: size,
        // The circle is cut here, in CSS, and not left to the drawing.
        //
        // Each set rounds its own corners with a mask it keeps inside the
        // picture and points at by name. That name has to be found again at
        // the moment of drawing, and a name is a fragile thing to depend on
        // for something as basic as being round: there is one per face on a
        // page full of faces, and a face that cannot find its own comes out
        // square. Cutting it here needs nothing found and nothing matched.
        borderRadius: "50%",
        overflow: "hidden",
        ...idleTiming(seed),
      }}
      // DiceBear builds this string from a fixed set of shapes and the
      // colours above. Nothing a member typed reaches it: the seed is four
      // numbers, checked here and again by the database.
      dangerouslySetInnerHTML={{ __html: svgFor(seed) }}
    />
  );
}
