import { inviteCard } from "@/lib/invite-card";
import { createClient } from "@/lib/supabase/client";
import { normalizeCode } from "@/lib/format";

/**
 * The picture for an invite link.
 *
 * Rendered per request rather than at build time, because the room it is
 * about did not exist when the site was built. A room that has closed, or a
 * code that never was one, still gets a card — the generic one — because a
 * broken image in a group chat looks like a broken app.
 */
export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code: raw } = await ctx.params;
  const code = normalizeCode(raw);
  if (code.length !== 4) return inviteCard({ room: null });

  let room: string | null = null;
  try {
    // A function that answers with a room's name and nothing else. The
    // service fetching this link has no session, so the ordinary row-level
    // security — members only — would hand back nothing at all.
    const { data } = await createClient().rpc("room_card_name", { p_code: code });
    room = typeof data === "string" && data.trim() ? data.trim() : null;
  } catch {
    // a card without the name still invites someone to the room
  }

  return inviteCard({ room, code });
}
