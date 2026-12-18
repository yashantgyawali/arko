"use client";

import { useEffect, useMemo, useState } from "react";
import { useRoomContext, type MemberRow } from "@/lib/room-context";
import { MIN_LOCK_MEMBERS, roomSize, threshold, type SkipRule } from "@/lib/format";
import { titleLeader, titlesForRoom } from "@/lib/titles";
import { TitleIcon, inkFor } from "@/components/TitleIcon";
import { Avatar } from "@/components/Avatar";
import { Tally } from "@/components/Tally";
import { useFlip } from "@/lib/use-flip";
import { YourSongs } from "@/components/guest/YourSongs";
import { PowerupShop } from "@/components/guest/PowerupShop";

const CARD_BG = "var(--paper)";
const CARD_BORDER = "var(--brown)";
const MUTED = "var(--brown)";

export function RoomTab({ onShare, onLeave }: { onShare: () => void; onLeave: () => void }) {
  const { room, members, myMember, queue } = useRoomContext();
  const [shopping, setShopping] = useState(false);
  // The host never votes or gets scored — showing up in this leaderboard
  // would read as the host competing in their own room.
  //
  // Ranked on everything earned tonight, spent or not. Ranking on the
  // balance would mean buying a powerup dropped you down the board, which
  // would turn the shop into a trap and teach people not to open it.
  const earned = (m: MemberRow) => m.points + m.points_spent;
  const ranked = members.filter((m) => !m.is_host).sort((a, b) => earned(b) - earned(a));
  // Overtaking somebody should look like overtaking somebody. Without this
  // the two rows swap between frames and nobody sees it happen.
  const rowRef = useFlip(ranked.map((m) => m.id));
  // Two taps to leave: it deletes your member row, so your score goes with it
  // and a mis-tap would be genuinely annoying to undo.
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(t);
  }, [armed]);

  // Drawn from the room's own id, so every phone in the room is chasing the
  // same awards and the next night's room draws a different hand.
  const titles = useMemo(() => (room ? titlesForRoom(room.id) : []), [room]);

  const rule = room?.skip_rule as SkipRule;
  const total = roomSize(members);
  const th = threshold(rule, total);

  if (!room) return null;

  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", background: "var(--page)", color: "var(--ink)", animation: "nFade 300ms ease" }}>
      <div className="pane-scroll" style={{ padding: "22px 16px 40px" }}>
        <div style={{ fontFamily: "var(--font-hand)", fontSize: 21, color: "var(--red)" }}>you&apos;re in</div>
        <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 32, lineHeight: 1.1, letterSpacing: "-0.03em" }}>
          {room.name}
        </div>

        <button
          onClick={onShare}
          className="link-btn"
          aria-label="Share the invite link"
          style={{
            marginTop: 16,
            display: "flex",
            alignItems: "center",
            gap: 12,
            background: "var(--yellow)",
            border: "2px solid var(--ink)",
            borderRadius: "var(--radius-md)",
            padding: "12px 14px",
            width: "100%",
            textAlign: "left",
          }}
        >
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "var(--ink)" }}>
              Room code
            </div>
            <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 24, letterSpacing: "0.16em", color: "var(--ink)" }}>
              {room.code}
            </div>
          </div>
          <span
            style={{
              border: "2px solid var(--ink)",
              borderRadius: "var(--radius-sm)",
              background: "var(--paper)",
              color: "var(--ink)",
              padding: "10px 16px",
              fontWeight: 700,
              fontSize: 14,
            }}
          >
            Invite
          </span>
        </button>

        <YourSongs />

        {/* The host earns nothing and queues nothing, so there is no wallet
            to open. */}
        {myMember && !myMember.is_host && (
          <button
            onClick={() => setShopping(true)}
            className="tap"
            style={{
              marginTop: 24,
              display: "flex",
              alignItems: "center",
              gap: 12,
              width: "100%",
              textAlign: "left",
              padding: "12px 14px",
              borderRadius: "var(--radius-md)",
              border: "2px solid var(--ink)",
              background: "var(--beige)",
              color: "var(--ink)",
              boxShadow: "5px 5px 0 0 var(--red)",
              cursor: "pointer",
            }}
          >
            <TitleIcon name="treasure-map" color="var(--red)" size={34} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 19 }}>
                Your points
              </span>
              <span style={{ display: "block", fontSize: 12, color: MUTED }}>
                Tap to spend them on a powerup
              </span>
            </span>
            <Tally
              value={myMember.points}
              style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 26, flex: "none" }}
            />
          </button>
        )}

        <div style={{ marginTop: 28, fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 22 }}>Best taste</div>
        <div style={{ marginTop: 3, fontSize: 13, color: MUTED }}>You get points for every song the room keeps.</div>
        <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          {ranked.length === 0 && (
            <div style={{ fontSize: 14, color: MUTED, padding: "4px 2px" }}>Nobody&apos;s queued anything yet.</div>
          )}
          {ranked.map((m, i) => {
            const mine = m.id === myMember?.id;
            return (
              <div
                key={m.id}
                ref={rowRef(m.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "10px 12px",
                  borderRadius: "var(--radius-md)",
                  border: `1px solid ${mine ? "var(--ink)" : CARD_BORDER}`,
                  background: mine ? "var(--beige)" : CARD_BG,
                }}
              >
                <div style={{ width: 22, textAlign: "center", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, color: MUTED, flex: "none" }}>
                  {i + 1}
                </div>
                <Avatar avatar={m.avatar} name={m.display_name} size={38} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 6, minWidth: 0 }}>
                    <span style={{ fontWeight: 700, fontSize: 15, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {m.display_name}
                    </span>
                    {mine && (
                      <span style={{ flex: "none", fontWeight: 600, fontSize: 14, color: MUTED }}>(You)</span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: MUTED }}>
                    {m.songs_kept} song{m.songs_kept === 1 ? "" : "s"} kept
                  </div>
                </div>
                <Tally
                  value={earned(m)}
                  style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 19, flex: "none" }}
                />
              </div>
            );
          })}
        </div>

        <div style={{ marginTop: 28, fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 21 }}>
          Titles up for grabs
        </div>
        <div style={{ fontFamily: "var(--font-hand)", fontSize: 18, color: "var(--red)" }}>
          handed out when the night ends
        </div>
        <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 12 }}>
          {titles.map((t) => {
            const leader = titleLeader(t, members, { queue });
            return (
              <div
                key={t.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 13,
                  border: `1px solid ${CARD_BORDER}`,
                  borderRadius: "var(--radius-md)",
                  padding: 14,
                  background: CARD_BG,
                }}
              >
                <TitleIcon name={t.icon} color={inkFor(t.id)} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{t.name}</div>
                  <div style={{ fontSize: 12, color: MUTED, textWrap: "pretty" }}>{t.desc}</div>
                </div>
                <div style={{ fontFamily: "var(--font-hand)", fontSize: 17, color: "var(--red)", flex: "none", textAlign: "right" }}>
                  {leader ? (leader.id === myMember?.id ? "You" : leader.display_name) : "—"}
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ marginTop: 28, border: `1px solid ${CARD_BORDER}`, borderRadius: "var(--radius-md)", padding: 16, background: CARD_BG }}>
          <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 18 }}>How it works</div>
          <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <div style={{ width: 22, height: 22, borderRadius: 999, background: "var(--ink)", flex: "none" }} />
              <div style={{ fontSize: 14 }}>
                {rule === "anyone"
                  ? "One Nein skips the song. Brutal room."
                  : rule === "two_thirds"
                    ? `${th} of ${total} Neins skips the song.`
                    : `More than half have to say Nein. That is ${th} of ${total} right now.`}
              </div>
            </div>
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <div style={{ width: 22, height: 22, borderRadius: 999, background: "var(--red)", flex: "none" }} />
              <div style={{ fontSize: 14 }}>
                {!room.ahoy_lock
                  ? "Ahoy is a vote for the song. It cannot lock one in."
                  : total < MIN_LOCK_MEMBERS
                    ? `Ahoy is a vote for the song. It takes ${MIN_LOCK_MEMBERS} people in the room to lock one in.`
                    : `${th} Ahoys locks the song in. No more skipping it.`}
              </div>
            </div>
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <div style={{ width: 22, height: 22, borderRadius: 999, background: "var(--yellow)", flex: "none" }} />
              <div style={{ fontSize: 14 }}>Add a song the room keeps. Your score goes up.</div>
            </div>
          </div>
        </div>

        {/* The host owns the room and is the machine playing the music —
            there's no coherent "leave" for them, so don't offer it. */}
        {!myMember?.is_host && (
        <>
        <button
          onClick={() => (armed ? onLeave() : setArmed(true))}
          className="tap"
          style={{
            marginTop: 28,
            width: "100%",
            padding: "14px 16px",
            borderRadius: "var(--radius-md)",
            border: `1px solid ${armed ? "var(--red)" : CARD_BORDER}`,
            background: armed ? "var(--red)" : "transparent",
            color: armed ? "var(--paper)" : "var(--brown)",
            fontWeight: 700,
            fontSize: 15,
            cursor: "pointer",
          }}
        >
          {armed ? "Tap again to leave" : "Exit room"}
        </button>
        <div style={{ marginTop: 8, textAlign: "center", fontSize: 12, color: MUTED }}>
          Songs you queued stay. Your score doesn&apos;t.
        </div>
        </>
        )}
      </div>
      {shopping && <PowerupShop onClose={() => setShopping(false)} />}
    </div>
  );
}
