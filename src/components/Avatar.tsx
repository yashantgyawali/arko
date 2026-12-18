import {
  AVATAR_COLORS,
  AVATAR_PROPS,
  avatarFromName,
  parseAvatar,
  type Avatar as AvatarParts,
} from "@/lib/avatar";

const INK = "#130d01";

/**
 * Eyes and mouths, drawn on a 64 box with the head between y=16 and y=58,
 * leaving the top right corner clear for whatever they brought with them.
 * Plain shapes rather than artwork: these are stamped at 26px in a scoreboard
 * row as often as they are at 120px in the picker, and anything finer than
 * this turns to mud at the small end.
 */
function Eyes({ i }: { i: number }) {
  const stroke = { stroke: INK, strokeWidth: 3, fill: "none", strokeLinecap: "round" as const };
  switch (i) {
    case 1: // happy
      return (
        <g {...stroke}>
          <path d="M19 36q5-7 10 0" />
          <path d="M35 36q5-7 10 0" />
        </g>
      );
    case 2: // wide
      return (
        <g>
          <circle cx="24" cy="34" r="6" fill="#fff" stroke={INK} strokeWidth="2.5" />
          <circle cx="40" cy="34" r="6" fill="#fff" stroke={INK} strokeWidth="2.5" />
          <circle cx="25" cy="35" r="2.6" fill={INK} />
          <circle cx="41" cy="35" r="2.6" fill={INK} />
        </g>
      );
    case 3: // sleepy
      return (
        <g {...stroke}>
          <path d="M19 34h10" />
          <path d="M35 34h10" />
        </g>
      );
    case 4: // wink
      return (
        <g>
          <circle cx="24" cy="34" r="3.4" fill={INK} />
          <path d="M35 35q5-6 10 0" {...stroke} />
        </g>
      );
    case 5: // shades
      return (
        <g fill={INK}>
          <rect x="15" y="28" width="15" height="11" rx="3" />
          <rect x="34" y="28" width="15" height="11" rx="3" />
          <rect x="29" y="31" width="6" height="3" />
        </g>
      );
    default: // dots
      return (
        <g fill={INK}>
          <circle cx="24" cy="34" r="3.6" />
          <circle cx="40" cy="34" r="3.6" />
        </g>
      );
  }
}

function Mouth({ i }: { i: number }) {
  const stroke = { stroke: INK, strokeWidth: 3, fill: "none", strokeLinecap: "round" as const };
  switch (i) {
    case 1: // flat
      return <path d="M26 47h12" {...stroke} />;
    case 2: // open
      return <ellipse cx="32" cy="47" rx="6" ry="5" fill={INK} />;
    case 3: // grin
      return (
        <g>
          <path d="M22 44h20a10 10 0 0 1-20 0z" fill={INK} />
          <path d="M24 45.5h16" stroke="#fff" strokeWidth="2" />
        </g>
      );
    case 4: // squiggle
      return <path d="M23 47q4.5-5 9 0t9 0" {...stroke} />;
    case 5: // singing
      return (
        <g>
          <ellipse cx="32" cy="47" rx="5" ry="6.5" fill={INK} />
          <ellipse cx="32" cy="50" rx="3" ry="2.6" fill="#f16147" />
        </g>
      );
    default: // smile
      return <path d="M24 45q8 8 16 0" {...stroke} />;
  }
}

/**
 * Somebody's face.
 *
 * Takes the stored string rather than parsed parts so every call site can
 * hand over a member row untouched. No avatar on the row — everyone who
 * joined before this existed — gets one derived from their name instead of a
 * blank, so a room is never a column of identical circles.
 */
export function Avatar({
  avatar,
  name,
  size = 38,
  showProp = true,
}: {
  avatar?: string | null;
  name: string;
  size?: number;
  showProp?: boolean;
}) {
  const parts: AvatarParts = parseAvatar(avatar) ?? avatarFromName(name);
  const prop = AVATAR_PROPS[parts.prop];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label={name}
      style={{ flex: "none", display: "block" }}
    >
      <rect
        x="9"
        y="16"
        width="46"
        height="42"
        rx="14"
        fill={AVATAR_COLORS[parts.color]}
        stroke={INK}
        strokeWidth="3"
      />
      <Eyes i={parts.eyes} />
      <Mouth i={parts.mouth} />
      {/* Whatever they brought, tucked over one shoulder. Dropped at small
          sizes, where it is a smudge that only makes the face harder to read. */}
      {showProp && prop && size >= 32 && (
        <g transform="rotate(10 48 13)" color={INK}>
          {/* A nested viewport rather than width and height on the <use>
              itself, which a symbol does not always honour. */}
          <svg x="36" y="2" width="24" height="24" viewBox="0 0 512 512">
            <use href={`#${prop}`} />
          </svg>
        </g>
      )}
    </svg>
  );
}
