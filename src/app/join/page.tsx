import type { Metadata } from "next";
import { JoinForm } from "@/components/guest/JoinForm";
import { createClient } from "@/lib/supabase/client";
import { normalizeCode } from "@/lib/format";

type Props = { searchParams: Promise<{ code?: string }> };

/**
 * An invite link is the only way most people ever reach arko, and it gets
 * pasted into a group chat where it has one line and one picture to say what
 * it is. Both of them name the room.
 */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { code } = await searchParams;
  const clean = normalizeCode(code ?? "");
  if (clean.length !== 4) {
    return { title: "Join a room", alternates: { canonical: "/join" } };
  }

  let room: string | null = null;
  try {
    const { data } = await createClient().rpc("room_card_name", { p_code: clean });
    room = typeof data === "string" && data.trim() ? data.trim() : null;
  } catch {
    // the card still works without it
  }

  const title = room ? `You're invited to ${room}` : "You're invited to a room on arko";
  const description = room
    ? `Join ${room} on arko. Add songs from your phone and vote off the ones nobody wants. No app, no sign up.`
    : "Add songs from your phone and vote off the ones nobody wants. No app, no sign up.";
  const image = { url: `/og/room/${clean}`, width: 1200, height: 630, alt: title };

  return {
    title,
    description,
    // A room is not a page anyone should land on from a search result, and
    // it will not exist by tomorrow.
    robots: { index: false, follow: false },
    openGraph: { title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function JoinPage({ searchParams }: Props) {
  const { code } = await searchParams;
  return <JoinForm initialCode={normalizeCode(code ?? "")} />;
}
