/**
 * The little character people pick for themselves before they join.
 *
 * Four choices — colour, eyes, mouth, and whatever instrument they brought —
 * stored as one short string like "3.1.4.7". Four small numbers rather than
 * a blob of JSON, because this travels on every member row, gets read by
 * everyone in the room, and will never need to hold anything else.
 */

export const AVATAR_COLORS = [
  "#f4513c", // tomato
  "#ff8a3d", // orange
  "#ffd02e", // yellow
  "#8fd130", // lime
  "#2fd0c5", // turquoise
  "#37a8f0", // sky
  "#a05cf7", // grape, the colour the blob was first drawn in
  "#ff6fae", // bubblegum
];

export const EYES_COUNT = 6;
export const MOUTH_COUNT = 6;

/** Symbol ids in public/title-icons.svg. The first is "brought nothing". */
export const AVATAR_PROPS = [
  "",
  "headphones",
  "microphone",
  "guitar",
  "saxophone",
  "trumpet",
  "audio-cassette",
  "boombox",
  "violin",
  "banjo",
  "accordion",
  "drum-kit",
  "musical-notes",
];

export type Avatar = { color: number; eyes: number; mouth: number; prop: number };

/**
 * The mascot: a grape blob in headphones with its mouth open.
 *
 * Also what the server renders before the browser has had its say. Fixed,
 * not random: a face rolled during server rendering and rolled again on the
 * client is two different faces, and React calls that a broken page.
 */
export const DEFAULT_AVATAR: Avatar = { color: 6, eyes: 0, mouth: 0, prop: 1 };
export type AvatarSlot = keyof Avatar;

export const SLOT_COUNTS: Record<AvatarSlot, number> = {
  color: AVATAR_COLORS.length,
  eyes: EYES_COUNT,
  mouth: MOUTH_COUNT,
  prop: AVATAR_PROPS.length,
};

export const SLOT_LABELS: Record<AvatarSlot, string> = {
  color: "Colour",
  eyes: "Eyes",
  mouth: "Mouth",
  prop: "Instrument",
};

export const AVATAR_SLOTS: AvatarSlot[] = ["color", "eyes", "mouth", "prop"];

function clamp(n: number, max: number): number {
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) % max : 0;
}

export function formatAvatar(a: Avatar): string {
  return `${a.color}.${a.eyes}.${a.mouth}.${a.prop}`;
}

/**
 * Anything unreadable becomes a face rather than nothing. A stored avatar is
 * four numbers a client wrote, so it can be out of date, out of range, or
 * flat-out wrong, and none of that is worth an empty hole in the scoreboard.
 */
export function parseAvatar(raw: string | null | undefined): Avatar | null {
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 4) return null;
  const [c, e, m, p] = parts.map((n) => Number.parseInt(n, 10));
  if ([c, e, m, p].some((n) => Number.isNaN(n))) return null;
  return {
    color: clamp(c, AVATAR_COLORS.length),
    eyes: clamp(e, EYES_COUNT),
    mouth: clamp(m, MOUTH_COUNT),
    prop: clamp(p, AVATAR_PROPS.length),
  };
}

/**
 * A face for somebody who never picked one — everyone who joined before this
 * existed, and anyone who skipped past it. Derived from the name, so it is
 * the same face every time and two people in a room rarely match.
 */
export function avatarFromName(name: string): Avatar {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < name.length; i++) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return {
    color: h % AVATAR_COLORS.length,
    eyes: (h >>> 3) % EYES_COUNT,
    mouth: (h >>> 7) % MOUTH_COUNT,
    prop: 0, // you only get an instrument by choosing one
  };
}

export function randomAvatar(): Avatar {
  const pick = (n: number) => Math.floor(Math.random() * n);
  return {
    color: pick(AVATAR_COLORS.length),
    eyes: pick(EYES_COUNT),
    mouth: pick(MOUTH_COUNT),
    prop: pick(AVATAR_PROPS.length),
  };
}

export function cycleSlot(a: Avatar, slot: AvatarSlot, step: 1 | -1): Avatar {
  const count = SLOT_COUNTS[slot];
  return { ...a, [slot]: (a[slot] + step + count) % count };
}
