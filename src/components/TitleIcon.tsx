/**
 * One award's icon, pulled out of a sprite and given a colour.
 *
 * All forty-eight drawings live in public/title-icons.svg as symbols. That is
 * seventy kilobytes of path data — fine as one file the browser caches and
 * asks for once, and far too much to carry in the page's JavaScript, where
 * every phone would pay for all of them to show five.
 *
 * The sprite is put into the page by <IconSprite />, so this points at a
 * symbol in the same document. The symbols are drawn in currentColor, so the
 * colour set here on the <svg> is the colour that comes out.
 */

/**
 * Six inks. The brand's own three first, then three that are nowhere else in
 * arko — a wall of red and yellow awards would read as one award.
 */
const INKS = [
  "#f16147", // red
  "#2f6b4f", // holly
  "#c8820f", // amber, deeper than the brand yellow, which vanishes on paper
  "#3d6fa8", // denim
  "#8a4f9e", // plum
  "#0f8a8a", // teal
];

/** Stable per title, so an award is always the same colour to everyone. */
export function inkFor(key: string): string {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return INKS[h % INKS.length];
}

export function TitleIcon({
  name,
  color,
  size = 34,
}: {
  name: string;
  color: string;
  size?: number;
}) {
  return (
    <svg width={size} height={size} style={{ color }} aria-hidden="true" focusable="false">
      <use href={`#${name}`} />
    </svg>
  );
}
