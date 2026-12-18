import { inviteCard, CARD_SIZE } from "@/lib/invite-card";

export const size = CARD_SIZE;
export const contentType = "image/png";
export const alt = "arko — the shared playlist app the whole room votes on";

/** The picture for the site itself, with no particular room behind it. */
export default function Image() {
  return inviteCard({ room: null });
}
