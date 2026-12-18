/**
 * Everybody's face.
 *
 * The drawing is not ours: the avatars come from three of DiceBear's sets,
 * generated on this machine from a seed. No network call, no account, and
 * the same seed always draws the same face, so a member row only has to
 * carry four small numbers. The first of those four also decides which of
 * the three sets the face comes from.
 *
 * Those four numbers are the whole stored format, and they are kept in that
 * shape on purpose: the database validates an avatar against
 * `^[0-9]{1,2}(\.[0-9]{1,2}){3}$` before it will store one, which means a
 * member row can never hold anything but digits and dots.
 */

/** Each slot runs 0 to 99, which is a hundred million faces. */
const SLOTS = 4;
const RANGE = 100;

export type Avatar = { seed: string };

/**
 * What the server draws before the browser has had its say. Fixed, not
 * random: a face rolled during server rendering and rolled again on the
 * client is two different faces, and React calls that a broken page.
 */
export const DEFAULT_AVATAR: Avatar = { seed: "7.21.3.48" };

export function formatAvatar(a: Avatar): string {
  return a.seed;
}

/** Anything that is not four small numbers never came from here. */
export function parseAvatar(raw: string | null | undefined): Avatar | null {
  if (!raw) return null;
  return /^\d{1,2}(\.\d{1,2}){3}$/.test(raw) ? { seed: raw } : null;
}

/**
 * A face for somebody who joined before any of this existed. Derived from
 * their name rather than left blank, so a room is never a column of
 * identical shapes.
 */
export function avatarFromName(name: string): Avatar {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const parts: number[] = [];
  for (let i = 0; i < SLOTS; i++) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    parts.push(Math.abs(h) % RANGE);
  }
  return { seed: parts.join(".") };
}

export function randomAvatar(): Avatar {
  return {
    seed: Array.from({ length: SLOTS }, () => Math.floor(Math.random() * RANGE)).join("."),
  };
}
