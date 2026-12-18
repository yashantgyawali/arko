import { ImageResponse } from "next/og";
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const CARD_SIZE = { width: 1200, height: 630 };

const BEIGE = "#faf1e4";
const INK = "#130d01";
const RED = "#f16147";
const BROWN = "#5a3a1f";
const YELLOW = "#f3b952";
const HOLLY = "#2f6b4f";

/**
 * The wordmark, read off disk and inlined.
 *
 * It has to be a data URL: the image is drawn on a server that has no idea
 * which host it is answering for, so a plain /arko-logo.svg would be a
 * relative path to nowhere.
 */
let wordmark: string | null = null;
function logoDataUrl(): string {
  if (wordmark) return wordmark;
  const svg = readFileSync(join(process.cwd(), "public", "arko-logo.svg"), "utf8");
  wordmark = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  return wordmark;
}

/**
 * The picture that shows up when someone drops an arko link into a group
 * chat, which is the only way anybody ever arrives at a room.
 *
 * No custom font. The brand's typeface would have to be fetched from
 * somewhere every time this renders, and a link preview that sometimes times
 * out is worse than one set in the default face.
 */
export function inviteCard({ room, code }: { room: string | null; code?: string }) {
  const bulbs = Array.from({ length: 26 }, (_, i) => [RED, YELLOW, HOLLY][i % 3]);
  const headline = room ? `You're invited to ${room}` : "Everyone votes. The room decides what plays next.";
  // Room names run to forty characters. Three lines of 76px would walk off
  // the bottom of the card, so long names get set smaller.
  const headlineSize = headline.length <= 34 ? 76 : headline.length <= 48 ? 64 : 54;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: BEIGE,
          color: INK,
          position: "relative",
        }}
      >
        {/* the light string, same as the one along the top of the app */}
        <div style={{ display: "flex", width: "100%", height: 26, background: INK, alignItems: "center", justifyContent: "space-around" }}>
          {bulbs.map((colour, i) => (
            <div key={i} style={{ width: 14, height: 14, borderRadius: 7, background: colour, display: "flex" }} />
          ))}
        </div>

        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "0 86px",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoDataUrl()} alt="arko" height={86} style={{ marginBottom: 34 }} />

          <div
            style={{
              fontSize: headlineSize,
              fontWeight: 800,
              letterSpacing: "-0.02em",
              lineHeight: 1.1,
              maxWidth: 1000,
              display: "flex",
            }}
          >
            {headline}
          </div>

          <div style={{ fontSize: 34, color: BROWN, marginTop: 26, display: "flex" }}>
            {room
              ? "Add songs from your phone. Vote off the ones nobody wants."
              : "A shared playlist the whole room votes on. Free, and there is no app."}
          </div>

          {code && (
            <div style={{ display: "flex", alignItems: "center", gap: 20, marginTop: 36 }}>
              <div
                style={{
                  display: "flex",
                  background: RED,
                  color: "#ffffff",
                  border: `5px solid ${INK}`,
                  borderRadius: 18,
                  padding: "14px 30px",
                  fontSize: 52,
                  fontWeight: 800,
                  letterSpacing: "0.18em",
                }}
              >
                {code}
              </div>
              <div style={{ fontSize: 30, color: BROWN, display: "flex" }}>is the room code</div>
            </div>
          )}
        </div>
      </div>
    ),
    CARD_SIZE,
  );
}
