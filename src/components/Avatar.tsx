import {
  AVATAR_COLORS,
  AVATAR_PROPS,
  avatarFromName,
  parseAvatar,
  type Avatar as AvatarParts,
} from "@/lib/avatar";

const INK = "#130d01";
const WHITE = "#fdf8f0";
const YELLOW = "#f3b952";

/**
 * The blob.
 *
 * A lopsided drip: a rounded top that melts down into four uneven feet,
 * drawn once and shared by every face in the app. The shape is what makes forty different avatars
 * look like one family rather than forty clip-art heads: change the colour,
 * the eyes, the mouth and what it is holding, and it is still obviously the
 * same creature.
 */
const BLOB =
  "M32 8 C19 8 11 18 10 30 C9 36 6 40 5 46 C4 51 9 54 14 51 " +
  "C18 48 22 51 25 54 C28 57 33 56 35 52 C37 48 42 48 46 52 " +
  "C51 57 58 54 58 47 C58 40 55 36 54 30 C53 18 45 8 32 8 Z";

/** The sheen on its left shoulder, same two strokes every time. */
function Shine() {
  return (
    <g stroke="rgba(255,255,255,0.34)" strokeWidth="2.6" strokeLinecap="round">
      <path d="M14 46l4-4" />
      <path d="M16 51l5-5" />
    </g>
  );
}

/**
 * Eyes, drawn big and slightly mismatched. Plain shapes rather than artwork:
 * these are stamped at 26px in a scoreboard row as often as they are at
 * 120px in the picker, and anything finer turns to mud at the small end.
 */
function Eyes({ i }: { i: number }) {
  const line = { stroke: INK, strokeWidth: 3, fill: "none", strokeLinecap: "round" as const };
  switch (i) {
    case 1: // happy
      return (
        <g {...line}>
          <path d="M18 33q5-8 10 0" />
          <path d="M36 33q5-8 10 0" />
        </g>
      );
    case 2: // beady
      return (
        <g fill={INK}>
          <circle cx="25" cy="32" r="3.6" />
          <circle cx="41" cy="32" r="3.6" />
        </g>
      );
    case 3: // sleepy
      return (
        <g {...line}>
          <path d="M19 32h10" />
          <path d="M37 32h10" />
        </g>
      );
    case 4: // wink
      return (
        <g>
          <ellipse cx="25" cy="31" rx="6.4" ry="7.2" fill={WHITE} stroke={INK} strokeWidth="2.6" />
          <circle cx="26.5" cy="33" r="3.1" fill={INK} />
          <path d="M37 33q5-8 10 0" {...line} />
        </g>
      );
    case 5: // shades
      return (
        <g>
          <rect x="14" y="25" width="16" height="12" rx="4" fill={INK} />
          <rect x="34" y="25" width="16" height="12" rx="4" fill={INK} />
          <rect x="29" y="28" width="6" height="3" fill={INK} />
        </g>
      );
    default: // googly, and a little crossed
      return (
        <g>
          <ellipse cx="24" cy="30" rx="7.2" ry="8" fill={WHITE} stroke={INK} strokeWidth="2.6" />
          <ellipse cx="41" cy="32" rx="6.4" ry="7.2" fill={WHITE} stroke={INK} strokeWidth="2.6" />
          <circle cx="26.5" cy="32" r="3.3" fill={INK} />
          <circle cx="43" cy="34" r="2.9" fill={INK} />
        </g>
      );
  }
}

function Mouth({ i }: { i: number }) {
  const line = { stroke: INK, strokeWidth: 3, fill: "none", strokeLinecap: "round" as const };
  switch (i) {
    case 1: // smile
      return <path d="M26 43q6 7 12 0" {...line} />;
    case 2: // flat
      return <path d="M27 44h10" {...line} />;
    case 3: // grin
      return (
        <g>
          <path d="M24 41h16a8 8 0 0 1-16 0z" fill={INK} />
          <path d="M26 42.5h12" stroke={WHITE} strokeWidth="2" />
        </g>
      );
    case 4: // squiggle
      return <path d="M25 44q4-5 8 0t8 0" {...line} />;
    case 5: // singing
      return (
        <g>
          <ellipse cx="32" cy="43" rx="4.6" ry="6.4" fill={INK} />
          <ellipse cx="32" cy="46.4" rx="2.8" ry="2.4" fill="#f16147" />
        </g>
      );
    default: // the open "oh"
      return <ellipse cx="32" cy="43" rx="6" ry="5.2" fill={INK} />;
  }
}

/**
 * Worn, not carried. Headphones are the one thing in the list that belongs on
 * a head rather than in a hand, and they are what the blob was wearing the
 * first time anybody drew it.
 */
function Headphones() {
  return (
    <g>
      <path
        d="M7 38a25 25 0 0 1 50 0"
        fill="none"
        stroke={INK}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <rect x="1" y="30" width="11" height="17" rx="5.5" fill={YELLOW} stroke={INK} strokeWidth="3" />
      <rect x="52" y="30" width="11" height="17" rx="5.5" fill={YELLOW} stroke={INK} strokeWidth="3" />
    </g>
  );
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
  const wearing = showProp && prop === "headphones";
  const holding = showProp && !!prop && !wearing && size >= 32;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label={name}
      style={{ flex: "none", display: "block" }}
    >
      {wearing && <Headphones />}
      <path d={BLOB} fill={AVATAR_COLORS[parts.color]} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <Shine />
      <Eyes i={parts.eyes} />
      <Mouth i={parts.mouth} />
      {/* Everything else is carried, tucked over one shoulder. Dropped at
          small sizes, where it is a smudge that only makes the face harder
          to read. */}
      {holding && (
        <g transform="rotate(10 48 13)" color={INK}>
          <svg x="38" y="1" width="24" height="24" viewBox="0 0 512 512">
            <use href={`#${prop}`} />
          </svg>
        </g>
      )}
    </svg>
  );
}
