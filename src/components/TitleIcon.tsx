/**
 * One award's icon, pulled out of a sprite.
 *
 * All forty-eight drawings live in public/title-icons.svg as symbols. That is
 * seventy kilobytes of path data — fine as one file the browser caches and
 * asks for once, and far too much to carry in the page's JavaScript, where
 * every phone would pay for all of them to show five.
 *
 * The symbols carry their own ink fill rather than currentColor: an icon
 * referenced across file boundaries inherits from the page in every browser
 * that matters, but there is nothing to gain by betting on it.
 */
export function TitleIcon({ name, size = 22 }: { name: string; size?: number }) {
  return (
    <svg width={size} height={size} aria-hidden="true" focusable="false">
      <use href={`/title-icons.svg#${name}`} />
    </svg>
  );
}
