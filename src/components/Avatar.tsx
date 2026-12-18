import { createAvatar } from "@dicebear/core";
import { thumbs } from "@dicebear/collection";
import { avatarFromName, parseAvatar } from "@/lib/avatar";

/**
 * The colours a face can come in. arko's own palette rather than DiceBear's,
 * every one of them light enough that the black eyes and mouth read on top.
 */
const SHAPE_COLORS = [
  "f4513c", // tomato
  "ff8a3d", // orange
  "ffd02e", // yellow
  "8fd130", // lime
  "2fd0c5", // turquoise
  "37a8f0", // sky
  "a05cf7", // grape
  "ff6fae", // bubblegum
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

  const svg = createAvatar(thumbs, {
    seed,
    shapeColor: SHAPE_COLORS,
    // The face sits on whatever is behind it: a white field, a beige card,
    // the host's dark rail. A painted background would box it in.
    backgroundColor: ["transparent"],
    radius: 0,
    scale: 88,
  }).toString();

  if (drawn.size >= MAX_CACHED) drawn.clear();
  drawn.set(seed, svg);
  return svg;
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
  /** Kept so older call sites still type-check. The set has no props. */
  showProp?: boolean;
}) {
  const seed = (parseAvatar(avatar) ?? avatarFromName(name)).seed;

  return (
    <span
      role="img"
      aria-label={name}
      style={{ display: "block", flex: "none", width: size, height: size }}
      // DiceBear builds this string from a fixed set of shapes and the
      // colours above. Nothing a member typed reaches it: the seed is four
      // numbers, checked here and again by the database.
      dangerouslySetInnerHTML={{ __html: svgFor(seed) }}
    />
  );
}
