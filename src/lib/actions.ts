import { supabase } from "@/lib/supabase/client";
import type { SkipRule } from "@/lib/format";

const RULE_MAP: Record<SkipRule, SkipRule> = {
  majority: "majority",
  two_thirds: "two_thirds",
  anyone: "anyone",
};

export async function createRoom(name: string, skipRule: SkipRule, autoFill: boolean) {
  const { data, error } = await supabase.rpc("create_room", {
    p_name: name,
    p_skip_rule: RULE_MAP[skipRule],
    p_auto_fill: autoFill,
  });
  if (error) throw error;
  return data;
}

/**
 * `elsewhere` is somebody saying they are not in the room with the speakers,
 * which is what decides whether the song plays on their own phone. The host
 * can still switch it either way afterwards.
 */
export async function joinRoom(
  code: string,
  displayName: string,
  avatar: string,
  elsewhere: boolean,
) {
  const { data, error } = await supabase.rpc("join_room", {
    p_code: code.toUpperCase(),
    p_display_name: displayName,
    p_avatar: avatar,
    p_elsewhere: elsewhere,
  });
  if (error) throw error;
  return data;
}

/** Changing your face mid-night. Everyone sees it on the next realtime tick. */
export async function setMyAvatar(roomId: string, avatar: string) {
  const { error } = await supabase.rpc("set_my_avatar", {
    p_room_id: roomId,
    p_avatar: avatar,
  });
  if (error) throw error;
}

export async function castVote(
  roomId: string,
  queueItemId: string,
  value: "nein" | "ahoy",
) {
  const { error } = await supabase.rpc("cast_vote", {
    p_room_id: roomId,
    p_queue_item_id: queueItemId,
    p_value: value,
  });
  if (error) throw error;
}

export async function addToQueue(
  roomId: string,
  track: {
    videoId: string;
    title: string;
    artist: string;
    durationS: number;
    thumbUrl: string | null;
  },
) {
  const { data, error } = await supabase.rpc("add_to_queue", {
    p_room_id: roomId,
    p_video_id: track.videoId,
    p_title: track.title,
    p_artist: track.artist,
    p_duration_s: track.durationS,
    p_thumb_url: track.thumbUrl,
  });
  if (error) throw error;
  return data;
}

export async function removeFromQueue(roomId: string, queueItemId: string) {
  const { error } = await supabase.rpc("remove_from_queue", {
    p_room_id: roomId,
    p_queue_item_id: queueItemId,
  });
  if (error) throw error;
}

/**
 * Sets the order of your own queued songs. `itemIds` has to be every one of
 * them, which is what lets the server tell a real reorder from a stale list.
 *
 * It redeals your songs across the slots you already hold in the rotation, so
 * nobody else's place in the line moves and nobody can reorder their way to
 * the front.
 */
export async function reorderMyQueue(roomId: string, itemIds: string[]) {
  const { error } = await supabase.rpc("reorder_my_queue", {
    p_room_id: roomId,
    p_item_ids: itemIds,
  });
  if (error) throw error;
}

// Leaving actually removes you, so you stop counting toward the vote
// threshold — a guest who walked out was quietly making every song harder to
// vote out. Songs you queued stay in the queue; your votes go with you.
export async function leaveRoom(roomId: string) {
  const { error } = await supabase.rpc("leave_room", { p_room_id: roomId });
  if (error) throw error;
}

export async function removeMember(roomId: string, memberId: string) {
  const { error } = await supabase.rpc("remove_member", {
    p_room_id: roomId,
    p_member_id: memberId,
  });
  if (error) throw error;
}

// Both of these name the song they mean. Without that the server could only be
// told "end whatever is playing", so a request that raced an advance landed on
// the next song instead of being ignored.
export async function hostSkip(roomId: string, queueItemId: string) {
  const { error } = await supabase.rpc("host_skip", {
    p_room_id: roomId,
    p_queue_item_id: queueItemId,
  });
  if (error) throw error;
}

export async function markNowPlayingFinished(roomId: string, queueItemId: string) {
  const { error } = await supabase.rpc("mark_now_playing_finished", {
    p_room_id: roomId,
    p_queue_item_id: queueItemId,
  });
  if (error) throw error;
}

export async function markPlaybackStarted(roomId: string) {
  const { error } = await supabase.rpc("mark_playback_started", {
    p_room_id: roomId,
  });
  if (error) throw error;
}

// Pause is room state, not just the host's own player — everyone's clock has
// to stop with the music.
export async function pausePlayback(roomId: string, queueItemId: string) {
  const { error } = await supabase.rpc("pause_playback", {
    p_room_id: roomId,
    p_queue_item_id: queueItemId,
  });
  if (error) throw error;
}

export async function resumePlayback(roomId: string, queueItemId: string) {
  const { error } = await supabase.rpc("resume_playback", {
    p_room_id: roomId,
    p_queue_item_id: queueItemId,
  });
  if (error) throw error;
}

/**
 * Hands the whole room to whoever opens the returned link. That's a bearer
 * credential for skipping songs, changing the rules and removing people, so
 * the server issues it random, single-use and short-lived.
 */
export async function createHostHandoff(roomId: string): Promise<string> {
  const { data, error } = await supabase.rpc("create_host_handoff", { p_room_id: roomId });
  if (error) throw error;
  return data as string;
}

export async function cancelHostHandoff(roomId: string) {
  const { error } = await supabase.rpc("cancel_host_handoff", { p_room_id: roomId });
  if (error) throw error;
}

export async function claimHost(token: string) {
  const { data, error } = await supabase.rpc("claim_host", { p_token: token });
  if (error) throw error;
  return data;
}

export async function clearVerdict(roomId: string) {
  const { error } = await supabase.rpc("clear_verdict", { p_room_id: roomId });
  if (error) throw error;
}

export const MAX_ROOM_NAME = 40;

export async function updateRoomSettings(
  roomId: string,
  skipRule: SkipRule,
  ahoyLock: boolean,
  autoFill: boolean,
  name: string,
) {
  const { data, error } = await supabase.rpc("update_room_settings", {
    p_room_id: roomId,
    p_skip_rule: skipRule,
    p_ahoy_lock: ahoyLock,
    p_auto_fill: autoFill,
    p_name: name,
  });
  if (error) throw error;
  return data;
}

export type HistorySong = {
  videoId: string;
  title: string;
  artist: string;
  durationS: number;
  thumbUrl: string | null;
  ahoys: number;
  neins: number;
  score: number;
  timesKept: number;
  timesSkipped: number;
};

/**
 * Every song the app has finished, best-loved first.
 *
 * Deliberately across all rooms: a night is a room, and the point of a
 * history is that it outlives the night.
 */
export async function songHistory(limit = 200): Promise<HistorySong[]> {
  const { data, error } = await supabase.rpc("song_history", { p_limit: limit });
  if (error) throw error;
  return (data ?? []).map((r) => ({
    videoId: r.video_id,
    title: r.title,
    artist: r.artist,
    durationS: r.duration_s,
    thumbUrl: r.thumb_url,
    ahoys: r.ahoys,
    neins: r.neins,
    score: r.score,
    timesKept: r.times_kept,
    timesSkipped: r.times_skipped,
  }));
}

// Powerups. Prices live on the server so a tampered client cannot buy
// cheaply; these are here only so the cards can show what things cost.
export const BUMP_UP_COST = 30;
export const BUMP_TOP_COST = 90;
export const SHIELD_ONE_COST = 60;
export const SHIELD_ANY_COST = 150;
export const DOUBLE_NEIN_COST = 120;

export async function buyBump(roomId: string, queueItemId: string, toTop: boolean) {
  const { error } = await supabase.rpc("buy_bump", {
    p_room_id: roomId,
    p_queue_item_id: queueItemId,
    p_to_top: toTop,
  });
  if (error) throw error;
}

// A null target shields you from the next Nein from anyone, which is the
// expensive one.
export async function buyShield(roomId: string, targetMemberId: string | null) {
  const { error } = await supabase.rpc("buy_shield", {
    p_room_id: roomId,
    p_target_member_id: targetMemberId,
  });
  if (error) throw error;
}

/**
 * Hold a Nein that counts twice. It spends itself on your next one, unless
 * a shield stops that Nein, in which case it waits for the song after.
 */
export async function buyDouble(roomId: string) {
  const { error } = await supabase.rpc("buy_double", { p_room_id: roomId });
  if (error) throw error;
}

/** Love a song, or take it back. Returns true if it is now loved. */
export async function toggleLove(roomId: string, queueItemId: string) {
  const { data, error } = await supabase.rpc("toggle_love", {
    p_room_id: roomId,
    p_queue_item_id: queueItemId,
  });
  if (error) throw error;
  return data === true;
}

/** Let one person play the song on their own device, or take it back. */
export async function setCanListen(roomId: string, memberId: string, on: boolean) {
  const { error } = await supabase.rpc("set_can_listen", {
    p_room_id: roomId,
    p_member_id: memberId,
    p_on: on,
  });
  if (error) throw error;
}
