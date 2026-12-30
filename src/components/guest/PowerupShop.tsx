"use client";

import { useEffect, useMemo, useState } from "react";
import { useRoomContext } from "@/lib/room-context";
import {
  BUMP_TOP_COST,
  BUMP_UP_COST,
  DOUBLE_NEIN_COST,
  SHIELD_ANY_COST,
  SHIELD_ONE_COST,
  buyBump,
  buyDouble,
  buyShield,
} from "@/lib/actions";
import { thumb } from "@/lib/format";
import { TitleIcon } from "@/components/TitleIcon";
import { Avatar } from "@/components/Avatar";
import { Tally } from "@/components/Tally";
import { errorText } from "@/lib/errors";

const MUTED = "var(--brown)";

type Kind = "bump-up" | "bump-top" | "shield-one" | "shield-any" | "double-nein";

type Card = {
  kind: Kind;
  name: string;
  line: string;
  cost: number;
  icon: string;
  ink: string;
  /** What you pick after tapping it, if anything. */
  picks: "song" | "person" | null;
};

const CARDS: Card[] = [
  {
    kind: "bump-up",
    name: "Bump up",
    line: "One of your songs moves up a place.",
    cost: BUMP_UP_COST,
    icon: "fast-forward-button",
    ink: "#3d6fa8",
    picks: "song",
  },
  {
    kind: "bump-top",
    name: "Bump on top",
    line: "One of your songs plays next. No waiting.",
    cost: BUMP_TOP_COST,
    icon: "sprint",
    ink: "#f16147",
    picks: "song",
  },
  {
    kind: "shield-one",
    name: "Shield one",
    line: "Pick somebody. Their next Nein on your song bounces off. One shield works per song.",
    cost: SHIELD_ONE_COST,
    icon: "gloves",
    ink: "#2f6b4f",
    picks: "person",
  },
  {
    kind: "shield-any",
    name: "Shield any",
    line: "The next Nein on your song bounces off. Whoever threw it. One shield works per song.",
    cost: SHIELD_ANY_COST,
    icon: "gate",
    ink: "#8a4f9e",
    picks: null,
  },
  {
    kind: "double-nein",
    name: "Double Nein",
    line: "Your next Nein counts as two. A shield still stops it, and then you keep it.",
    cost: DOUBLE_NEIN_COST,
    icon: "thumb-down",
    ink: "#b3402e",
    picks: null,
  },
];

/**
 * The shop. Four things, two cheap and two not, bought with the points the
 * room has given you for songs it kept.
 *
 * Prices are checked again on the server, so these numbers are a label and
 * not a lock. The cards that cost more than you have are still readable and
 * still say what they do: knowing what you are saving for is half of why
 * you would keep queueing songs.
 */
export function PowerupShop({ onClose }: { onClose: () => void }) {
  const { room, members, myMember, queued, shields } = useRoomContext();
  const [open, setOpen] = useState<Kind | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [cheer, setCheer] = useState<string | null>(null);

  const points = myMember?.points ?? 0;
  const doubles = myMember?.doubles ?? 0;

  // Your songs still waiting, with the place each one holds in the room's
  // running order, so "up a place" has something to point at.
  const mine = useMemo(
    () =>
      queued
        .map((q, i) => ({ q, place: i + 1 }))
        .filter(({ q }) => myMember && q.added_by === myMember.id),
    [queued, myMember],
  );

  // The host never votes, so there is no sense in shielding yourself from
  // them, and none in shielding yourself from yourself.
  const targets = members.filter((m) => !m.is_host && m.id !== myMember?.id);

  const held = shields.filter((s) => s.member_id === myMember?.id && !s.consumed_at);

  useEffect(() => {
    if (!cheer) return;
    const t = setTimeout(() => {
      setCheer(null);
      onClose();
    }, 1100);
    return () => clearTimeout(t);
  }, [cheer, onClose]);

  if (!room || !myMember) return null;

  const run = async (label: string, work: () => Promise<void>) => {
    setBusy(true);
    setErr(null);
    try {
      await work();
      setCheer(label);
    } catch (e) {
      setErr(errorText(e) || "That did not go through.");
      setBusy(false);
      return;
    }
    setBusy(false);
  };

  const card = CARDS.find((c) => c.kind === open) ?? null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Spend your points"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 70,
        background: "rgba(19,13,1,.55)",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        padding: "24px 12px calc(16px + var(--safe-b))",
        animation: "nFade 180ms ease",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="card-thick"
        style={{
          width: "100%",
          maxWidth: 460,
          maxHeight: "86vh",
          overflowY: "auto",
          padding: 18,
          boxShadow: "8px 8px 0 0 var(--yellow)",
          animation: "nRise 280ms cubic-bezier(0,.35,0,1.25) both",
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: "var(--font-hand)", fontSize: 20, color: "var(--red)" }}>
              spend it on something silly
            </div>
            <div
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 800,
                fontSize: 28,
                lineHeight: 1.1,
                letterSpacing: "-0.03em",
              }}
            >
              Powerups
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="tap"
            style={{
              flex: "none",
              width: 36,
              height: 36,
              borderRadius: 999,
              border: "2px solid var(--ink)",
              background: "var(--paper)",
              color: "var(--ink)",
              fontSize: 18,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            ×
          </button>
        </div>

        <div
          style={{
            marginTop: 14,
            display: "flex",
            alignItems: "center",
            gap: 10,
            border: "2px solid var(--ink)",
            borderRadius: "var(--radius-md)",
            background: "var(--yellow)",
            padding: "10px 14px",
          }}
        >
          <TitleIcon name="treasure-map" color="var(--ink)" size={26} />
          <div style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 700 }}>Yours to spend</div>
          <Tally
            value={points}
            style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 24 }}
          />
        </div>

        {doubles > 0 && (
          <div style={{ marginTop: 10, fontSize: 13, color: MUTED, textWrap: "pretty" }}>
            Holding {doubles} double Nein{doubles === 1 ? "" : "s"}. The next one you throw
            counts as two.
          </div>
        )}

        {held.length > 0 && (
          <div style={{ marginTop: 10, fontSize: 13, color: MUTED, textWrap: "pretty" }}>
            Holding {held.length} shield{held.length === 1 ? "" : "s"}:{" "}
            {held
              .map((s) =>
                s.target_member_id
                  ? (members.find((m) => m.id === s.target_member_id)?.display_name ?? "someone")
                  : "anyone",
              )
              .join(", ")}
            {held.length > 1 && ". One of them works per song, the rest keep."}
            .
          </div>
        )}

        {cheer ? (
          <div
            style={{
              marginTop: 22,
              padding: "28px 16px",
              textAlign: "center",
              border: "2px solid var(--ink)",
              borderRadius: "var(--radius-md)",
              background: "var(--beige)",
            }}
          >
            <div
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 800,
                fontSize: 26,
                animation: "nPop 420ms cubic-bezier(0,.35,0,1.4) both",
              }}
            >
              {cheer}
            </div>
          </div>
        ) : card && card.picks ? (
          <Picker
            card={card}
            mine={mine}
            targets={targets}
            busy={busy}
            onBack={() => {
              setOpen(null);
              setErr(null);
            }}
            onPickSong={(id) =>
              run(card.kind === "bump-top" ? "Straight to the front" : "Up a place", () =>
                buyBump(room.id, id, card.kind === "bump-top"),
              )
            }
            onPickPerson={(id) => run("Shield up", () => buyShield(room.id, id))}
          />
        ) : (
          <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 12 }}>
            {CARDS.map((c) => {
              const afford = points >= c.cost;
              return (
                <button
                  key={c.kind}
                  className="tap"
                  disabled={busy}
                  onClick={() => {
                    setErr(null);
                    if (c.picks) {
                      setOpen(c.kind);
                      return;
                    }
                    if (c.kind === "double-nein") {
                      run("Twice as loud", () => buyDouble(room.id));
                      return;
                    }
                    run("Shield up", () => buyShield(room.id, null));
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    width: "100%",
                    textAlign: "left",
                    padding: 14,
                    borderRadius: "var(--radius-md)",
                    border: "2px solid var(--ink)",
                    background: "var(--paper)",
                    color: "var(--ink)",
                    cursor: busy ? "default" : "pointer",
                    opacity: afford ? 1 : 0.55,
                    boxShadow: afford ? `5px 5px 0 0 ${c.ink}` : "none",
                  }}
                >
                  <span
                    style={{
                      flex: "none",
                      width: 54,
                      height: 54,
                      display: "grid",
                      placeItems: "center",
                      borderRadius: "var(--radius-sm)",
                      border: "2px solid var(--ink)",
                      background: "var(--beige)",
                    }}
                  >
                    <TitleIcon name={c.icon} color={c.ink} size={32} />
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span
                      style={{
                        display: "block",
                        fontFamily: "var(--font-display)",
                        fontWeight: 800,
                        fontSize: 19,
                      }}
                    >
                      {c.name}
                    </span>
                    <span style={{ display: "block", fontSize: 13, color: MUTED, textWrap: "pretty" }}>
                      {c.line}
                    </span>
                  </span>
                  <span
                    style={{
                      flex: "none",
                      alignSelf: "stretch",
                      display: "grid",
                      placeItems: "center",
                      minWidth: 52,
                      padding: "0 10px",
                      borderRadius: "var(--radius-sm)",
                      border: "2px solid var(--ink)",
                      background: afford ? c.ink : "var(--beige)",
                      color: afford ? "var(--paper)" : MUTED,
                      fontFamily: "var(--font-display)",
                      fontWeight: 800,
                      fontSize: 18,
                    }}
                  >
                    {c.cost}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {err && (
          <div style={{ marginTop: 12, fontSize: 13, fontWeight: 700, color: "var(--red)" }}>
            {err === "not enough points" ? "Not enough points for that one yet." : err}
          </div>
        )}

        {!cheer && !card && (
          <div style={{ marginTop: 14, fontSize: 12, color: MUTED, textWrap: "pretty" }}>
            Spending never costs you your place on the board. That still counts everything you
            have earned tonight.
          </div>
        )}
      </div>
    </div>
  );
}

function Picker({
  card,
  mine,
  targets,
  busy,
  onBack,
  onPickSong,
  onPickPerson,
}: {
  card: Card;
  mine: {
    q: { id: string; title: string; artist: string; video_id: string; thumb_url: string | null };
    place: number;
  }[];
  targets: { id: string; display_name: string; avatar: string | null }[];
  busy: boolean;
  onBack: () => void;
  onPickSong: (id: string) => void;
  onPickPerson: (id: string) => void;
}) {
  const songs = card.picks === "song";
  const empty = songs
    ? mine.length === 0
      ? "You have no songs waiting. Queue one first."
      : null
    : targets.length === 0
      ? "Nobody else is here to shield yourself from yet."
      : null;

  return (
    <div style={{ marginTop: 16 }}>
      <button
        onClick={onBack}
        className="link-btn"
        style={{
          background: "none",
          border: "none",
          padding: 0,
          color: MUTED,
          fontSize: 13,
          fontWeight: 700,
          textDecoration: "underline",
          cursor: "pointer",
        }}
      >
        ← all powerups
      </button>
      <div
        style={{
          marginTop: 10,
          fontFamily: "var(--font-display)",
          fontWeight: 800,
          fontSize: 20,
        }}
      >
        {songs ? "Which song?" : "Shield against who?"}
      </div>

      {empty ? (
        <div style={{ marginTop: 12, fontSize: 14, color: MUTED }}>{empty}</div>
      ) : (
        <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          {songs &&
            mine.map(({ q, place }) => {
              // Nothing to buy: it is already the song that plays next.
              const stuck = card.kind === "bump-up" && place === 1;
              return (
                <button
                  key={q.id}
                  className="tap"
                  disabled={busy || stuck}
                  onClick={() => onPickSong(q.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    width: "100%",
                    textAlign: "left",
                    padding: 10,
                    borderRadius: "var(--radius-md)",
                    border: `2px solid ${stuck ? "var(--brown)" : "var(--ink)"}`,
                    background: "var(--paper)",
                    color: "var(--ink)",
                    opacity: stuck ? 0.5 : 1,
                    cursor: stuck ? "default" : "pointer",
                  }}
                >
                  <span
                    style={{
                      flex: "none",
                      width: 26,
                      fontFamily: "var(--font-display)",
                      fontWeight: 800,
                      fontSize: 15,
                      color: MUTED,
                      textAlign: "center",
                    }}
                  >
                    {place}
                  </span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={q.thumb_url || thumb(q.video_id)}
                    alt=""
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: "var(--radius-sm)",
                      objectFit: "cover",
                      flex: "none",
                    }}
                  />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span
                      style={{
                        display: "block",
                        fontWeight: 700,
                        fontSize: 14,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {q.title}
                    </span>
                    <span style={{ display: "block", fontSize: 12, color: MUTED }}>
                      {stuck ? "already next" : q.artist}
                    </span>
                  </span>
                </button>
              );
            })}

          {!songs &&
            targets.map((m) => (
              <button
                key={m.id}
                className="tap"
                disabled={busy}
                onClick={() => onPickPerson(m.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  width: "100%",
                  textAlign: "left",
                  padding: 10,
                  borderRadius: "var(--radius-md)",
                  border: "2px solid var(--ink)",
                  background: "var(--paper)",
                  color: "var(--ink)",
                  cursor: "pointer",
                }}
              >
                <Avatar avatar={m.avatar} name={m.display_name} size={38} />
                <span style={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: 15 }}>
                  {m.display_name}
                </span>
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
