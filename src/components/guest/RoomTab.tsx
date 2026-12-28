"use client";

import { useEffect, useMemo, useState } from "react";
import { useRoomContext } from "@/lib/room-context";
import { MIN_LOCK_MEMBERS, roomSize, threshold, type SkipRule } from "@/lib/format";
import { titleLeader, titlesForRoom } from "@/lib/titles";
import { TitleIcon, inkFor } from "@/components/TitleIcon";
import { Tally } from "@/components/Tally";
import { YourSongs } from "@/components/guest/YourSongs";
import { PowerupShop } from "@/components/guest/PowerupShop";
import { RoomFaces, RoomPeople } from "@/components/RoomPeople";

const CARD_BG = "var(--paper)";
const CARD_BORDER = "var(--brown)";
const MUTED = "var(--brown)";

export function RoomTab({ onShare, onLeave }: { onShare: () => void; onLeave: () => void }) {
  const { room, members, myMember, queue, loves } = useRoomContext();
  const [shopping, setShopping] = useState(false);
  const [people, setPeople] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  // Newest first: the last thing you loved is the one you are still humming.
  const myLoved = useMemo(() => {
    if (!myMember) return [];
    const mine = loves
      .filter((l) => l.member_id === myMember.id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    return mine
      .map((l) => queue.find((q) => q.id === l.queue_item_id))
      .filter((q): q is NonNullable<typeof q> => !!q);
  }, [loves, queue, myMember]);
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

        {/* Who turned up, before anything else on the page. The host has had
            these faces in their bar all along; there was no way for anyone
            else in the room to see them. Says "playing" rather than "in the
            room" because the host is in the room and is not one of these:
            they are the speakers, and no song is counted against them. */}
        <div style={{ marginTop: 10, marginLeft: -11 }}>
          <RoomFaces onOpen={() => setPeople(true)} max={6} label="playing" />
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

        {/* Your score, and the only thing on this screen that is a door.
            Tapping the number opens the shop. */}
        {myMember && !myMember.is_host && (
          <div style={{ marginTop: 26, display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 22 }}>
                Your points
              </div>
              <div style={{ marginTop: 3, fontSize: 13, color: MUTED, textWrap: "pretty" }}>
                One for every song the room keeps. Tap them to spend them.
              </div>
            </div>
            <button
              onClick={() => setShopping(true)}
              className="tap"
              aria-label={`Spend your ${myMember.points} points on a powerup`}
              style={{
                flex: "none",
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "9px 14px",
                borderRadius: "var(--radius-md)",
                border: "2px solid var(--ink)",
                background: "var(--yellow)",
                color: "var(--ink)",
                boxShadow: "4px 4px 0 0 var(--ink)",
                cursor: "pointer",
              }}
            >
              <Tally
                value={myMember.points}
                style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 26 }}
              />
              <TitleIcon name="treasure-map" color="var(--ink)" size={24} />
            </button>
          </div>
        )}

        {/* The songs you hearted tonight, with the link to each, so the night
            is something you can take home rather than something that ends
            when the host closes the tab. */}
        {myMember && myLoved.length > 0 && (
          <div style={{ marginTop: 28 }}>
            <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 22 }}>
              Songs you loved
            </div>
            <div style={{ marginTop: 3, fontSize: 13, color: MUTED, textWrap: "pretty" }}>
              Yours to keep. Tap the link to take one with you.
            </div>
            <ul className="loved-list">
              {myLoved.map((q) => (
                <li key={q.id} className="loved-row">
                  <div className="loved-text">
                    <div className="loved-title">{q.title}</div>
                    <div className="loved-by">{q.artist}</div>
                  </div>
                  <button
                    className="loved-copy tap"
                    onClick={() => {
                      navigator.clipboard
                        ?.writeText(`https://www.youtube.com/watch?v=${q.video_id}`)
                        .catch(() => {});
                      setCopiedId(q.id);
                      window.setTimeout(() => setCopiedId((c) => (c === q.id ? null : c)), 1500);
                    }}
                    aria-label={`Copy the YouTube link for ${q.title}`}
                  >
                    {copiedId === q.id ? "Copied" : "Copy link"}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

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
      {people && <RoomPeople onClose={() => setPeople(false)} />}
    </div>
  );
}
