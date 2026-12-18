import type { MemberRow, QueueItemRow } from "@/lib/room-context";

/**
 * The silly awards handed out at the end of a night.
 *
 * There are far more in here than any one room sees. Each room draws its own
 * handful from the pile, so the titles you are playing for change from night
 * to night and nobody gets bored of chasing the same four.
 */

export type TitleStat =
  | "songs_kept"
  | "songs_skipped"
  | "neins_cast"
  | "songs_added"
  | "points"
  | "waiting"
  | "long_song"
  | "short_song"
  | "first_in"
  | "last_in"
  | "artists"
  | "same_artist";

export type Title = {
  /** Stable, so a room keeps the same titles every time it is opened. */
  id: string;
  name: string;
  desc: string;
  /** A symbol id in public/title-icons.svg. */
  icon: string;
  stat: TitleStat;
};

export const TITLES: Title[] = [
  // ---- songs the room let play ----
  { id: "crowd-pleaser", name: "Crowd pleaser", desc: "Most songs the room let play", icon: "party-popper", stat: "songs_kept" },
  { id: "good-ears", name: "Good ears", desc: "The room liked your picks the most", icon: "earbuds", stat: "songs_kept" },
  { id: "safe-hands", name: "Safe hands", desc: "Your songs almost never get cut", icon: "gloves", stat: "songs_kept" },
  { id: "party-starter", name: "Party starter", desc: "Most songs that made it all the way", icon: "party-hat", stat: "songs_kept" },
  { id: "room-pet", name: "Room's pet", desc: "The room says yes to you the most", icon: "sitting-dog", stat: "songs_kept" },

  // ---- songs the room cut off ----
  { id: "room-villain", name: "Room villain", desc: "Most songs cut off", icon: "devil-mask", stat: "songs_skipped" },
  { id: "skip-button", name: "Human skip button", desc: "The room keeps killing your songs", icon: "fast-forward-button", stat: "songs_skipped" },
  { id: "aux-crime", name: "Aux cord crime", desc: "Most songs the room threw out", icon: "siren", stat: "songs_skipped" },
  { id: "bold-choices", name: "Bold choices", desc: "Most songs that did not survive", icon: "dice-six-faces-six", stat: "songs_skipped" },
  { id: "reading-room", name: "Read the room", desc: "Most songs the room said no to", icon: "book-cover", stat: "songs_skipped" },

  // ---- Nein votes cast ----
  { id: "nein-machine", name: "Nein machine", desc: "Said Nein the most", icon: "thumb-down", stat: "neins_cast" },
  { id: "the-judge", name: "The judge", desc: "Voted a song off more than anyone", icon: "scales", stat: "neins_cast" },
  { id: "grumpy", name: "Grumpy pants", desc: "Hardest to please all night", icon: "angry-eyes", stat: "neins_cast" },
  { id: "trigger-finger", name: "Quick thumb", desc: "First to say no, every time", icon: "button-finger", stat: "neins_cast" },
  { id: "no-fun", name: "No fun allowed", desc: "Most Nein votes cast", icon: "cancel", stat: "neins_cast" },

  // ---- songs queued ----
  { id: "queue-hog", name: "Queue hog", desc: "Added the most songs", icon: "pig", stat: "songs_added" },
  { id: "dj-wannabe", name: "DJ for a day", desc: "Would not get off the aux", icon: "boombox", stat: "songs_added" },
  { id: "big-plans", name: "Big plans", desc: "Lined up more songs than anyone", icon: "scroll-unfurled", stat: "songs_added" },
  { id: "one-more", name: "Just one more", desc: "Kept adding songs all night", icon: "musical-notes", stat: "songs_added" },
  { id: "hands-on-aux", name: "Hands on the aux", desc: "Most songs put in the line", icon: "jack-plug", stat: "songs_added" },

  // ---- points ----
  { id: "best-taste", name: "Best taste", desc: "Most points tonight", icon: "trophy", stat: "points" },
  { id: "top-dog", name: "Top dog", desc: "Nobody scored higher", icon: "laurels-trophy", stat: "points" },
  { id: "the-goat", name: "The goat", desc: "Best score in the room", icon: "goat", stat: "points" },
  { id: "point-monster", name: "Point monster", desc: "Ran away with the score", icon: "crown", stat: "points" },

  // ---- songs still waiting in line ----
  { id: "still-cooking", name: "Still cooking", desc: "Most songs still waiting", icon: "cooking-pot", stat: "waiting" },
  { id: "long-game", name: "The long game", desc: "Has the most songs left to play", icon: "knot", stat: "waiting" },
  { id: "loaded-up", name: "Loaded up", desc: "Most songs sitting in the line", icon: "backpack", stat: "waiting" },
  { id: "not-done", name: "Not done yet", desc: "Still has the most songs coming", icon: "hourglass", stat: "waiting" },

  // ---- longest song queued ----
  { id: "marathon", name: "Marathon", desc: "Put on the longest song", icon: "run", stat: "long_song" },
  { id: "time-thief", name: "Time thief", desc: "Queued the one that would not end", icon: "sands-of-time", stat: "long_song" },
  { id: "epic", name: "Epic", desc: "Longest song of the night", icon: "moai", stat: "long_song" },
  { id: "sit-down", name: "Sit down for this", desc: "Queued the longest song", icon: "wooden-chair", stat: "long_song" },

  // ---- shortest song queued ----
  { id: "in-and-out", name: "In and out", desc: "Queued the shortest song", icon: "door", stat: "short_song" },
  { id: "blink", name: "Blink and miss it", desc: "Shortest song of the night", icon: "eyelashes", stat: "short_song" },
  { id: "quick-one", name: "Quick one", desc: "Put on the shortest song", icon: "sprint", stat: "short_song" },
  { id: "speed-run", name: "Speed run", desc: "Shortest song anyone queued", icon: "finish-line", stat: "short_song" },

  // ---- first in the room ----
  { id: "early-bird", name: "Early bird", desc: "First one here", icon: "rooster", stat: "first_in" },
  { id: "door-opener", name: "Held the door", desc: "Got here before everyone", icon: "gate", stat: "first_in" },
  { id: "day-one", name: "Day one", desc: "Here from the very start", icon: "sunrise", stat: "first_in" },

  // ---- last in the room ----
  { id: "late", name: "Fashionably late", desc: "Last one to show up", icon: "running-shoe", stat: "last_in" },
  { id: "slowpoke", name: "Slowpoke", desc: "Took the longest to get here", icon: "snail", stat: "last_in" },
  { id: "better-late", name: "Better late than never", desc: "Rolled in last", icon: "alarm-clock", stat: "last_in" },

  // ---- spread of artists ----
  { id: "all-over", name: "All over the place", desc: "Queued the most different artists", icon: "treasure-map", stat: "artists" },
  { id: "mix-master", name: "Mix master", desc: "Never picked the same artist twice", icon: "musical-keyboard", stat: "artists" },
  { id: "wide-net", name: "Wide net", desc: "Most artists in one night", icon: "spider-web", stat: "artists" },

  // ---- same artist over and over ----
  { id: "one-track", name: "One track mind", desc: "Kept picking the same artist", icon: "recycle", stat: "same_artist" },
  { id: "super-fan", name: "Super fan", desc: "Most songs by one artist", icon: "love-song", stat: "same_artist" },
  { id: "we-get-it", name: "We get it", desc: "Would not stop playing one artist", icon: "megaphone", stat: "same_artist" },
];

type Ctx = { queue: QueueItemRow[] };

/** Their songs, whatever happened to them. */
function songsOf(m: MemberRow, ctx: Ctx) {
  return ctx.queue.filter((q) => q.added_by === m.id);
}

/**
 * How a member measures up for one stat. Bigger always wins, so the few
 * awards that really want the smallest number are flipped here rather than
 * at the place that compares them. Zero means they are not in the running at
 * all, which is what keeps a title reading "nobody yet" until someone earns
 * it.
 */
const SCORE: Record<TitleStat, (m: MemberRow, ctx: Ctx) => number> = {
  songs_kept: (m) => m.songs_kept,
  songs_skipped: (m) => m.songs_skipped,
  neins_cast: (m) => m.neins_cast,
  songs_added: (m) => m.songs_added,
  points: (m) => m.points,
  waiting: (m, ctx) => songsOf(m, ctx).filter((q) => q.status === "queued").length,
  long_song: (m, ctx) => Math.max(0, ...songsOf(m, ctx).map((q) => q.duration_s)),
  short_song: (m, ctx) => {
    const durations = songsOf(m, ctx)
      .map((q) => q.duration_s)
      .filter((d) => d > 0);
    if (durations.length === 0) return 0;
    // A day of seconds, minus the song: still "bigger wins", and nothing real
    // ever gets close to the ceiling.
    return 86400 - Math.min(...durations);
  },
  first_in: (m) => {
    const ms = new Date(m.joined_at).getTime();
    return Number.isFinite(ms) ? 4102444800000 - ms : 0; // flipped, same trick
  },
  last_in: (m) => {
    const ms = new Date(m.joined_at).getTime();
    return Number.isFinite(ms) ? ms : 0;
  },
  artists: (m, ctx) => new Set(songsOf(m, ctx).map((q) => q.artist.toLowerCase())).size,
  same_artist: (m, ctx) => {
    const counts = new Map<string, number>();
    for (const q of songsOf(m, ctx)) {
      const key = q.artist.toLowerCase();
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const most = Math.max(0, ...counts.values());
    // One song by one artist is not a theme, it is a song.
    return most > 1 ? most : 0;
  },
};

/** Awards that make no sense until there is somebody to come second. */
const NEEDS_A_CROWD: Partial<Record<TitleStat, number>> = {
  first_in: 2,
  last_in: 2,
  artists: 2,
  same_artist: 2,
};

/**
 * Who is winning a title right now, or nobody.
 *
 * The host is left out for the same reason they are left out of the
 * scoreboard: they run the room, and a host winning their own party reads
 * like the house taking the pot.
 */
export function titleLeader(title: Title, members: MemberRow[], ctx: Ctx): MemberRow | null {
  const field = members.filter((m) => !m.is_host);
  if (field.length < (NEEDS_A_CROWD[title.stat] ?? 1)) return null;

  const score = SCORE[title.stat];
  let best: MemberRow | null = null;
  let bestValue = 0;
  for (const m of field) {
    const value = score(m, ctx);
    if (value <= 0) continue;
    // Strictly greater, so a tie goes to whoever got there first.
    if (value > bestValue) {
      best = m;
      bestValue = value;
    }
  }
  return best;
}

/** Tiny deterministic shuffle. Same seed, same order, on every device. */
function hash(seed: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return () => {
    h ^= h << 13;
    h >>>= 0;
    h ^= h >> 17;
    h ^= h << 5;
    h >>>= 0;
    return h / 4294967296;
  };
}

function shuffled<T>(items: T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const TITLES_PER_ROOM = 5;

/**
 * The handful of titles one room is playing for.
 *
 * Seeded by the room itself, which matters more than it looks: every phone in
 * the room has to be chasing the same awards, and a seed taken from the
 * device's own clock would hand two guests in different time zones two
 * different lists. A room's seed never changes, so the titles hold still all
 * night, and the next night's room draws a different hand.
 *
 * One title per stat. Two awards counting the same number would always be
 * won by the same person, which is no fun for anyone else.
 */
export function titlesForRoom(seed: string, count = TITLES_PER_ROOM): Title[] {
  const rand = hash(seed);
  const byStat = new Map<TitleStat, Title[]>();
  for (const t of TITLES) {
    const list = byStat.get(t.stat);
    if (list) list.push(t);
    else byStat.set(t.stat, [t]);
  }
  return shuffled([...byStat.keys()], rand)
    .slice(0, count)
    .map((stat) => {
      const options = byStat.get(stat)!;
      return options[Math.floor(rand() * options.length)];
    });
}
