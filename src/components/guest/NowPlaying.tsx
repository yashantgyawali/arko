"use client";

import { useState } from "react";
import { useRoomContext } from "@/lib/room-context";
import { castVote, toggleLove } from "@/lib/actions";
import { voteCounts } from "@/lib/derive";
import { mmss, roomSize, threshold, thumb, thumbHi, type SkipRule } from "@/lib/format";
import { VoteMeter } from "@/components/VoteMeter";
import { Logo } from "@/components/Logo";
import { LyricsTicker } from "@/components/guest/LyricsTicker";
import { LoveFloats } from "@/components/LoveFloats";
import { GuestAudioKey, GuestAudioLayer, useGuestAudio } from "@/components/guest/GuestAudio";
import { TitleIcon } from "@/components/TitleIcon";

export function NowPlaying() {
  const { room, members, votes, myMember, nowPlaying, loves, elapsedS, isPaused } = useRoomContext();
  const [copied, setCopied] = useState(false);
  const audio = useGuestAudio();

  if (!room) return null;

  if (!nowPlaying) {
    return (
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: 40, textAlign: "center" }}>
        <div>
          <div style={{ display: "flex", justifyContent: "center" }}>
            <TitleIcon name="sitting-dog" color="var(--brown)" size={56} />
          </div>
          <div style={{ marginTop: 10, fontFamily: "var(--font-hand)", fontSize: 22, color: "var(--red)" }}>
            quiet for now
          </div>
          <div style={{ marginTop: 6, fontSize: 15, color: "var(--brown)" }}>
            Nothing&apos;s queued. Go add something the room will love.
          </div>
        </div>
      </div>
    );
  }

  const { nein, ahoy } = voteCounts(votes);
  const total = roomSize(members);
  const rule = room.skip_rule as SkipRule;
  const th = threshold(rule, total);
  const locked = nowPlaying.locked;
  // Voting only opens once the host's player has actually reached PLAYING —
  // otherwise a couple of quick taps could vote a song out before the room
  // ever heard it, which is indistinguishable from it never having played.
  const started = !!nowPlaying.audio_started_at;
  const myVote = votes.find((v) => v.member_id === myMember?.id)?.value;
  const progressPct = Math.min(100, (elapsedS / nowPlaying.duration_s) * 100);
  const songLoves = loves.filter((l) => l.queue_item_id === nowPlaying.id);
  const loveCount = songLoves.length;
  const loved = !!myMember && songLoves.some((l) => l.member_id === myMember.id);
  const canVote = !locked && started && !!myMember;

  const vote = (value: "nein" | "ahoy") => {
    if (!canVote) return;
    castVote(room.id, nowPlaying.id, value).catch(console.error);
  };

  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", animation: "nFade 300ms ease" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "18px 16px 4px" }}>
        <Logo height={22} />
        <div style={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: 15, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {room.name}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            background: "var(--yellow)",
            border: "2px solid var(--ink)",
            borderRadius: 999,
            padding: "5px 12px 5px 9px",
            flex: "none",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/spark.svg" alt="" style={{ width: 14, height: 14 }} />
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 13 }}>
            {myMember?.points ?? 0}
          </span>
        </div>
      </div>

      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", padding: "10px 16px 4px" }}>
        <div
          style={{
            position: "relative",
            flex: 1,
            minHeight: 0,
            borderRadius: "var(--radius-lg)",
            overflow: "hidden",
            background: "var(--ink)",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={thumbHi(nowPlaying.video_id)}
            alt=""
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
            onError={(e) => {
              const fallback = nowPlaying.thumb_url ?? thumb(nowPlaying.video_id);
              if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
            }}
          />
          {audio.available && audio.listening && <GuestAudioLayer containerRef={audio.containerRef} />}

          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(to top, rgba(19,13,1,.95), rgba(19,13,1,.58) 44%, rgba(19,13,1,.14) 78%, rgba(19,13,1,0) 93%)",
            }}
          />

          {audio.available && audio.stuck && (
            <button className="guest-audio-nudge" onClick={audio.retry}>
              Tap to hear it
            </button>
          )}

          <LoveFloats />

          {/* Top right, where the artwork is emptiest: the two things you
              might want to do with a song that is not voting on it. */}
          <div className="np-tools">
            {audio.available && <GuestAudioKey listening={audio.listening} onToggle={audio.toggle} />}
            <button
              className={loved ? "np-tool np-tool-love is-loved" : "np-tool np-tool-love"}
              onClick={() => {
                toggleLove(room.id, nowPlaying.id).catch(console.error);
              }}
              aria-pressed={loved}
              aria-label={loved ? "Take your love back" : "Love this song"}
              title={loved ? "Take it back" : "Love this one"}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill={loved ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 20.4s-7.6-4.7-7.6-9.6a4.4 4.4 0 0 1 7.6-3 4.4 4.4 0 0 1 7.6 3c0 4.9-7.6 9.6-7.6 9.6z" />
              </svg>
              {loveCount > 0 && <span className="np-tool-count">{loveCount}</span>}
            </button>
            <button
              className="np-tool"
              onClick={() => {
                navigator.clipboard
                  ?.writeText(`https://www.youtube.com/watch?v=${nowPlaying.video_id}`)
                  .catch(() => {});
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1500);
              }}
              aria-label="Copy this song's YouTube link"
              title="Copy the YouTube link"
            >
              {copied ? (
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4.5 12.5l5 5 10-11" />
                </svg>
              ) : (
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="9" y="9" width="11" height="11" rx="2.5" />
                  <path d="M15 5.5A2.5 2.5 0 0 0 12.5 3h-7A2.5 2.5 0 0 0 3 5.5v7A2.5 2.5 0 0 0 5.5 15" />
                </svg>
              )}
            </button>
          </div>

          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "18px 18px 16px" }}>
            <LyricsTicker />
            {locked && (
              <span
                style={{
                  display: "inline-block",
                  marginBottom: 10,
                  borderRadius: 999,
                  background: "var(--red)",
                  color: "var(--paper)",
                  fontSize: 12,
                  fontWeight: 700,
                  padding: "4px 12px",
                }}
              >
                locked in
              </span>
            )}
            <div
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 800,
                fontSize: 24,
                lineHeight: 1.15,
                color: "var(--paper)",
                textWrap: "pretty",
              }}
            >
              {nowPlaying.title}
            </div>
            <div style={{ marginTop: 4, fontSize: 14, color: "rgba(250,241,228,.78)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {nowPlaying.artist} · added by {members.find((m) => m.id === nowPlaying.added_by)?.display_name ?? "someone"}
            </div>
            {/* The same wandering stroke the host's console runs, with a
                note riding the head of it. */}
            <div className="stage-track">
              <span className="stage-time">{mmss(Math.min(elapsedS, nowPlaying.duration_s))}</span>
              <div className="stage-line-wrap">
                <div className="stage-line">
                  <div className="stage-line-fill" style={{ width: `${progressPct}%` }} />
                </div>
                <span className="stage-head" aria-hidden="true" style={{ left: `${progressPct}%` }}>
                  <TitleIcon name="musical-notes" color="var(--yellow)" size={19} />
                </span>
              </div>
              <span className="stage-time">{mmss(nowPlaying.duration_s)}</span>
            </div>

            {!locked && (
              <div className="np-vote">
                <button
                  onClick={() => vote("nein")}
                  disabled={!canVote}
                  aria-pressed={myVote === "nein"}
                  aria-label="Nein, skip this song"
                  className={myVote === "nein" ? "np-key np-key-nein is-on tap" : "np-key np-key-nein tap"}
                >
                  <span className="np-key-face">
                    <TitleIcon name="thumb-down" color="currentColor" size={30} />
                  </span>
                  <span className="np-key-word">Nein</span>
                </button>
                <button
                  onClick={() => vote("ahoy")}
                  disabled={!canVote}
                  aria-pressed={myVote === "ahoy"}
                  aria-label="Ahoy, keep this song"
                  className={myVote === "ahoy" ? "np-key np-key-ahoy is-on tap" : "np-key np-key-ahoy tap"}
                >
                  <span className="np-key-face">
                    <TitleIcon name="party-popper" color="currentColor" size={30} />
                  </span>
                  <span className="np-key-word">Ahoy</span>
                </button>
              </div>
            )}
          </div>

          {started && isPaused && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                background: "rgba(19,13,1,.62)",
              }}
            >
              <span style={{ fontSize: 30, color: "var(--beige)" }}>❙❙</span>
              <span style={{ color: "var(--beige)", fontWeight: 700, fontSize: 14 }}>
                paused by the host
              </span>
            </div>
          )}

          {!started && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
                background: "rgba(19,13,1,.55)",
              }}
            >
              <div
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 999,
                  border: "3px solid var(--yellow)",
                  borderTopColor: "var(--red)",
                  animation: "nSpin 900ms linear infinite",
                }}
              />
              <span style={{ color: "var(--beige)", fontWeight: 700, fontSize: 14 }}>starting…</span>
            </div>
          )}
        </div>

        <div style={{ marginTop: 14 }}>
          <VoteMeter neinPct={(nein / total) * 100} ahoyPct={(ahoy / total) * 100} thresholdPct={(th / total) * 100} compact />
        </div>
        {locked && (
          <div style={{ marginTop: 8, textAlign: "center", fontWeight: 700, fontSize: 13, color: "var(--brown)" }}>
            The room locked this one in.
          </div>
        )}
      </div>
    </div>
  );
}
