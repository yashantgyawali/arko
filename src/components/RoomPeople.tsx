"use client";

import { useEffect, useState } from "react";
import { removeMember, setCanListen } from "@/lib/actions";
import { useRoomContext, type MemberRow } from "@/lib/room-context";
import { roomSize } from "@/lib/format";
import { Avatar } from "@/components/Avatar";
import { errorText } from "@/lib/errors";

/**
 * Who is in the room, faces and all.
 *
 * Everybody gets to look. The host also gets to remove somebody: the
 * anonymous, no-login design means one person can end up as two members if
 * they join from a second device, and with no account identity there is
 * nothing to dedupe against automatically.
 */
/**
 * How many are playing, and whether the one reading is one of them.
 *
 * The host is left out of the count everywhere a number appears, because
 * they are the speakers rather than a vote, and the thresholds have always
 * counted them that way. A list that said eight while a song needed four
 * of seven to go was quietly telling two different stories.
 */
function playerLine(players: number, youPlay: boolean): string {
  if (players === 0) return youPlay ? "Just you so far." : "Nobody else yet.";
  const people = players === 1 ? "1 person" : `${players} people`;
  return youPlay ? `${people}, you included.` : `${people}, not counting you.`;
}

export function RoomPeople({ onClose }: { onClose: () => void }) {
  const { room, members, myMember, listeningIds } = useRoomContext();
  const canRemove = !!myMember?.is_host;
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [soundBusyId, setSoundBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Removing somebody is not undoable, so the button asks first, and the
  // question expires rather than sitting there armed.
  useEffect(() => {
    if (!confirmId) return;
    const t = setTimeout(() => setConfirmId(null), 3000);
    return () => clearTimeout(t);
  }, [confirmId]);

  if (!room) return null;

  async function confirmRemove(member: MemberRow) {
    if (!room) return;
    setBusyId(member.id);
    setError(null);
    try {
      await removeMember(room.id, member.id);
    } catch (err) {
      setError(errorText(err) || "Couldn't remove that person.");
    } finally {
      setBusyId(null);
      setConfirmId(null);
    }
  }

  return (
    <div
      onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(19,13,1,.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="card-thick"
        style={{ padding: 24, width: "100%", maxWidth: 400, maxHeight: "80vh", overflowY: "auto", boxShadow: "8px 8px 0 0 var(--yellow)" }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
          <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 22, flex: 1 }}>In the room</div>
          <button onClick={onClose} className="btn" style={{ flex: "none", padding: "6px 14px", fontSize: 13 }}>
            Done
          </button>
        </div>
        <div style={{ marginTop: 4, fontSize: 13, color: "var(--brown)" }}>
          {playerLine(roomSize(members), !myMember?.is_host)}
        </div>

        {error && (
          <div role="alert" style={{ marginTop: 10, fontSize: 13, fontWeight: 700, color: "var(--red)" }}>
            {error}
          </div>
        )}

        <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 12 }}>
          {members.map((m) => {
            const confirming = confirmId === m.id;
            return (
              <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 11 }}>
                <Avatar avatar={m.avatar} name={m.display_name} size={34} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {m.display_name}
                    {myMember?.id === m.id && (
                      <span style={{ marginLeft: 6, color: "var(--brown)", fontWeight: 700 }}>(you)</span>
                    )}
                    {m.is_host && (
                      <span className="arko-tag" style={{ marginLeft: 8, padding: "1px 8px", fontSize: 11 }}>
                        host
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--brown)" }}>
                    {m.songs_added === 1 ? "1 song added" : `${m.songs_added} songs added`}
                    {m.can_listen && !m.is_host && (
                      // Granted and actually playing are different things, and
                      // only their own device knows the second one.
                      listeningIds.includes(m.id) ? (
                        <span style={{ color: "var(--holly)", fontWeight: 700 }}> · listening now</span>
                      ) : (
                        <span style={{ color: "var(--brown)", fontWeight: 700 }}>
                          {" "}
                          · has the sound, not turned on
                        </span>
                      )
                    )}
                  </div>
                </div>

                {/* The host hands out the sound one person at a time. Theirs
                    is the room's speakers; this is somebody playing the same
                    song on their own phone, which only makes sense on
                    headphones, so it is never on by default. */}
                {canRemove && !m.is_host && (
                  <button
                    onClick={async () => {
                      if (!room) return;
                      setSoundBusyId(m.id);
                      setError(null);
                      try {
                        await setCanListen(room.id, m.id, !m.can_listen);
                      } catch (err) {
                        setError(errorText(err) || "Couldn't change that.");
                      } finally {
                        setSoundBusyId(null);
                      }
                    }}
                    disabled={soundBusyId === m.id}
                    aria-pressed={m.can_listen}
                    aria-label={
                      m.can_listen
                        ? `Stop ${m.display_name} playing the song on their own device`
                        : `Let ${m.display_name} play the song on their own device`
                    }
                    title={m.can_listen ? "Take the sound back" : "Let them hear it"}
                    className={m.can_listen ? "sound-key is-on" : "sound-key"}
                  >
                    <SpeakerIcon on={m.can_listen} />
                  </button>
                )}
                {canRemove &&
                  !m.is_host &&
                  (confirming ? (
                    <button
                      onClick={() => confirmRemove(m)}
                      disabled={busyId === m.id}
                      className="btn"
                      style={{ flex: "none", padding: "7px 13px", fontSize: 12, background: "var(--red)", color: "var(--paper)" }}
                    >
                      {busyId === m.id ? "Removing…" : "Sure?"}
                    </button>
                  ) : (
                    <button
                      onClick={() => setConfirmId(m.id)}
                      aria-label={`Remove ${m.display_name} from the room`}
                      title="Remove from the room"
                      className="icon-remove"
                      style={{ flex: "none", width: 30, height: 30, fontSize: 15, lineHeight: 1 }}
                    >
                      ×
                    </button>
                  ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** On: a speaker with waves. Off: the same speaker, crossed out. */
function SpeakerIcon({ on }: { on: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
      {on ? (
        <>
          <path d="M16 9.2a4 4 0 0 1 0 5.6" />
          <path d="M18.7 6.5a7.8 7.8 0 0 1 0 11" />
        </>
      ) : (
        <path d="M16.5 9.5l5 5m0-5l-5 5" />
      )}
    </svg>
  );
}

/**
 * The faces themselves: a few overlapping, the count, and a tap to open the
 * list. The same control the host has in their bar, so a guest can see who
 * turned up without having to ask the room.
 */
export function RoomFaces({
  onOpen,
  max = 5,
  label,
}: {
  onOpen: () => void;
  max?: number;
  /** Words after the count. The host's bar has none: the faces sit next to
   *  the room's name and the context is obvious. */
  label?: string;
}) {
  const { members } = useRoomContext();
  // Players, so the faces and the number agree with each other and with the
  // threshold. The host is the speakers, not a vote.
  const players = members.filter((m) => !m.is_host);
  if (players.length === 0) return null;
  return (
    <button
      onClick={onOpen}
      className="console-faces"
      aria-label={`${players.length} playing. Open the list.`}
      title="Who's in the room"
    >
      {players.slice(0, max).map((m) => (
        <span key={m.id} className="console-face">
          <Avatar avatar={m.avatar} name={m.display_name} size={30} />
        </span>
      ))}
      <span className="console-count">{players.length}</span>
      {label && <span className="console-faces-label">{label}</span>}
    </button>
  );
}
