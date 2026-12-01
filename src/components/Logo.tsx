/**
 * Both marks ship together and CSS picks one, rather than the component
 * reading the season itself: that keeps Logo usable from a server component
 * and off the client bundle, and the swap lands on the same frame as the
 * rest of the decorations, which hang off the same attribute.
 *
 * `display` is deliberately not set inline — an inline style would outrank
 * the rule that hides whichever mark is out of season.
 */
export function Logo({
  height = 32,
  invert = false,
}: {
  height?: number;
  invert?: boolean;
}) {
  const style = { height, width: "auto", filter: invert ? "invert(1)" : undefined };
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/arko-logo.svg" alt="arko" className="arko-logo-plain" style={style} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/arko-logo-christmas.svg" alt="arko" className="arko-logo-hat" style={style} />
    </>
  );
}
