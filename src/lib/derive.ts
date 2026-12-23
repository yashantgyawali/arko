import type { QueueItemRow, VoteRow } from "@/lib/room-context";

/**
 * A shielded Nein is still on the row, so the person who cast it can see
 * that it landed and was stopped. It just does not count towards anything,
 * here or in the skip threshold.
 *
 * Neins are weighed rather than counted, because one somebody paid to
 * double is worth two of them.
 */
export function voteCounts(votes: VoteRow[]) {
  let nein = 0;
  let ahoy = 0;
  let blocked = 0;
  for (const v of votes) {
    if (v.value === "nein") {
      if (v.blocked) blocked++;
      else nein += v.weight ?? 1;
    } else if (v.value === "ahoy") ahoy++;
  }
  return { nein, ahoy, blocked };
}

/**
 * The order the queue will actually play in, mirroring advance_room_queue.
 *
 * Anything somebody has paid to move goes first, highest boost at the front,
 * because that is what they bought: a place ahead of the rotation.
 *
 * The server picks one song at a time — whoever has waited longest since
 * their own last song, first-come-first-served among their songs — so a plain
 * sort can't express it: every pick changes who is next. This replays that
 * greedy choice to the end of the queue so "Up next" shows the real running
 * order instead of raw insertion order, which after rotation is nobody's
 * playing order.
 */
export function upNextOrder(queue: QueueItemRow[]): QueueItemRow[] {
  // Songs whose queuer has left carry a null added_by and share one bucket,
  // matching the server's `is not distinct from`.
  const queuerOf = (q: QueueItemRow) => q.added_by ?? "~departed";

  const lastPlayed = new Map<string, number>();
  let latest = 0;
  for (const q of queue) {
    if (!q.audio_started_at) continue; // never actually played, so never a turn
    const at = new Date(q.audio_started_at).getTime();
    const key = queuerOf(q);
    if (at > (lastPlayed.get(key) ?? -Infinity)) lastPlayed.set(key, at);
    if (at > latest) latest = at;
  }

  const remaining = queue
    .filter((q) => q.status === "queued")
    .sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at));

  // Stands in for "and then that one played". Seeded above every real
  // timestamp so it still sorts last even if the server clock runs ahead.
  let after = Math.max(latest, Date.now()) + 1;

  const order: QueueItemRow[] = [];
  while (remaining.length > 0) {
    let pick = 0;
    let bestBoost = -Infinity;
    let longestWait = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const boost = remaining[i].boost;
      const waited = lastPlayed.get(queuerOf(remaining[i])) ?? -Infinity;
      // Boost outranks the rotation. Below that, strict < on the wait, and
      // `remaining` is position-sorted, so ties go to whoever queued first:
      // the same tie-break the server uses.
      if (boost > bestBoost || (boost === bestBoost && waited < longestWait)) {
        bestBoost = boost;
        longestWait = waited;
        pick = i;
      }
    }
    const [next] = remaining.splice(pick, 1);
    lastPlayed.set(queuerOf(next), after++);
    order.push(next);
  }
  return order;
}
