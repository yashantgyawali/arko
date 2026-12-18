"use client";

import { Avatar } from "@/components/Avatar";
import {
  AVATAR_SLOTS,
  SLOT_LABELS,
  cycleSlot,
  formatAvatar,
  randomAvatar,
  type Avatar as AvatarParts,
} from "@/lib/avatar";

/**
 * Build a face before you walk in.
 *
 * One row of arrows per thing you can change, flanking the face itself, so
 * every control is a thumb's width from the thing it changes and nothing has
 * to be opened or scrolled to. The labels sit under the arrows rather than
 * beside them: on a 360px phone there is no beside.
 */
export function AvatarPicker({
  value,
  onChange,
  name,
}: {
  value: AvatarParts;
  onChange: (next: AvatarParts) => void;
  name: string;
}) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "auto 1fr auto",
        alignItems: "center",
        gap: "6px 10px",
        padding: "14px 12px",
        border: "2px solid var(--ink)",
        borderRadius: "var(--radius-md)",
        background: "var(--paper)",
      }}
    >
      <div
        style={{
          gridColumn: 2,
          gridRow: `1 / span ${AVATAR_SLOTS.length}`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 8,
        }}
      >
        <Avatar avatar={formatAvatar(value)} name={name || "you"} size={104} />
        <button
          type="button"
          onClick={() => onChange(randomAvatar())}
          className="link-btn"
          style={{
            fontFamily: "var(--font-hand)",
            fontSize: 17,
            color: "var(--red)",
            textDecoration: "underline",
            padding: "2px 6px",
          }}
        >
          surprise me
        </button>
      </div>

      {AVATAR_SLOTS.map((slot, row) => (
        <Row
          key={slot}
          row={row + 1}
          label={SLOT_LABELS[slot]}
          onBack={() => onChange(cycleSlot(value, slot, -1))}
          onNext={() => onChange(cycleSlot(value, slot, 1))}
        />
      ))}
    </div>
  );
}

function Row({
  row,
  label,
  onBack,
  onNext,
}: {
  row: number;
  label: string;
  onBack: () => void;
  onNext: () => void;
}) {
  return (
    <>
      <button
        type="button"
        onClick={onBack}
        className="arrow-btn"
        style={{ gridColumn: 1, gridRow: row }}
        aria-label={`Previous ${label.toLowerCase()}`}
      >
        ‹
      </button>
      <button
        type="button"
        onClick={onNext}
        className="arrow-btn"
        style={{ gridColumn: 3, gridRow: row }}
        aria-label={`Next ${label.toLowerCase()}`}
      >
        ›
      </button>
    </>
  );
}
