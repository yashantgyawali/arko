import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { LandingActions } from "@/components/LandingActions";
import { TitleIcon } from "@/components/TitleIcon";
import { SITE_URL } from "@/lib/format";

export const metadata: Metadata = {
  title: "arko — the shared playlist app the whole room votes on",
  description:
    "arko gana is a free shared playlist app for a party, a road trip or an office. Everyone adds songs from their own phone and the room votes the bad ones off. No app to install, no sign up.",
  keywords: [
    "arko gana",
    "arko",
    "shared playlist app",
    "gamified playlist app",
    "group playlist voting",
    "party playlist app",
    "collaborative playlist",
    "road trip music app",
    "jukebox app",
  ],
  alternates: { canonical: "/" },
};

const STEPS = [
  {
    icon: "boombox",
    ink: "#f16147",
    title: "Start a room",
    body: "You get a four letter code. Your laptop or your TV is the speaker for the night.",
  },
  {
    icon: "smartphone",
    ink: "#3d6fa8",
    title: "Everyone joins",
    body: "They open the link on their phone and type the code. There is no app to install and no account to make.",
  },
  {
    icon: "vote",
    ink: "#2f6b4f",
    title: "The room decides",
    body: "Anyone can add a song. Anyone can say Nein to it. If enough people agree, the song is gone.",
  },
];

const PERKS = [
  {
    icon: "trophy",
    ink: "#c8820f",
    title: "Points for good taste",
    body: "A song the room lets play earns you points. A song the room throws out costs you some.",
  },
  {
    icon: "party-popper",
    ink: "#8a4f9e",
    title: "Silly awards at the end",
    body: "Crowd pleaser. Room villain. Slowpoke. There are forty-seven in all, and every room plays for a different five.",
  },
  {
    icon: "recycle",
    ink: "#0f8a8a",
    title: "Nobody hogs the aux",
    body: "arko goes round the room song by song. The person with twenty songs waits their turn like everyone else.",
  },
];

const QUESTIONS = [
  {
    q: "Is arko free?",
    a: "Yes. The whole thing is free. There are no ads and there is nothing to buy.",
  },
  {
    q: "Do I need an app?",
    a: "No. arko runs in the browser you already have. Open the link, type the code, you are in.",
  },
  {
    q: "What does arko gana mean?",
    a: "It is Nepali for the next song. That was the only thing anyone in that car wanted to say.",
  },
  {
    q: "Where does the music come from?",
    a: "YouTube, playing on the screen of whoever started the room. Everyone else just votes from their phone.",
  },
  {
    q: "How many people can join?",
    a: "As many as you can fit in the room. Four friends on a sofa works. So does a full office.",
  },
  {
    q: "Why is the button called Nein?",
    a: "It was our word for a hard no, years before any of this was an app. The whole story is further up this page.",
  },
];

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "arko",
      alternateName: "arko gana",
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Any modern web browser",
      url: SITE_URL,
      description:
        "A free shared playlist app where everyone adds songs from their phone and the room votes the bad ones off.",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@type": "FAQPage",
      mainEntity: QUESTIONS.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
  ],
};

const SECTION: React.CSSProperties = {
  width: "100%",
  maxWidth: 680,
  margin: "0 auto",
  padding: "56px 24px 0",
  textAlign: "left",
};

const H2: React.CSSProperties = {
  fontFamily: "var(--font-display)",
  fontWeight: 800,
  fontSize: 28,
  lineHeight: 1.15,
  letterSpacing: "-0.02em",
  margin: 0,
  textWrap: "balance",
};

const HAND: React.CSSProperties = {
  fontFamily: "var(--font-hand)",
  fontSize: 19,
  color: "var(--red)",
  marginTop: 4,
};

const BODY: React.CSSProperties = { fontSize: 16.5, lineHeight: 1.6, textWrap: "pretty" };

export default function LandingPage() {
  return (
    <main style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      {/* Above the fold, untouched. Everything below it is for the people who
          arrived from a search engine rather than from a friend's invite. */}
      <section
        style={{
          minHeight: "100vh",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "40px 24px",
          textAlign: "center",
          gap: 4,
        }}
      >
        <Logo height={72} />
        <h1
          style={{
            marginTop: 14,
            marginBottom: 0,
            fontSize: 20,
            fontWeight: 400,
            lineHeight: 1.45,
            maxWidth: 320,
            fontFamily: "inherit",
          }}
        >
          Everyone votes. The room decides what plays next.
        </h1>

        <LandingActions />

        <div style={{ marginTop: 28, fontFamily: "var(--font-hand)", fontSize: 16, color: "var(--brown)", maxWidth: 320 }}>
          free, and it works best with everyone in the same room
        </div>
      </section>

      <section style={SECTION} id="how-it-works">
        <h2 style={H2}>How arko gana works</h2>
        <p style={HAND}>three steps, and one of them is typing your name</p>
        <ol style={{ listStyle: "none", padding: 0, margin: "22px 0 0", display: "flex", flexDirection: "column", gap: 18 }}>
          {STEPS.map((step, i) => (
            <li key={step.title} style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
              <TitleIcon name={step.icon} color={step.ink} size={44} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 style={{ margin: 0, fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 18 }}>
                  {i + 1}. {step.title}
                </h3>
                <p style={{ ...BODY, margin: "4px 0 0" }}>{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section style={SECTION} id="why">
        <h2 style={H2}>Why I made this</h2>
        <p style={HAND}>it starts in the back of a car</p>
        <div style={{ display: "flex", gap: 18, alignItems: "flex-start", marginTop: 22 }}>
          <TitleIcon name="steering-wheel" color="#5a3a1f" size={44} />
          <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 14 }}>
            <p style={{ ...BODY, margin: 0 }}>
              Years ago a few of us took a road trip. One person drove. That same person held the
              aux cord the whole way. The rest of us did not like one song, and there was nothing
              we could do about it, because the playlist belonged to whoever had their phone
              plugged in.
            </p>
            <p style={{ ...BODY, margin: 0 }}>
              That is where arko started. We talked about building it on that drive. None of us
              could build anything yet. It was six or seven years ago. So here we are.
            </p>
            <p style={{ ...BODY, margin: 0 }}>
              Back then we said <strong>nein</strong> all the time. It was how you said no when
              you really meant it. Nobody remembers how it started and nobody could explain it to
              you now. The button that votes a song off is called Nein, and that is where it
              comes from.
            </p>
          </div>
        </div>
      </section>

      <section style={SECTION} id="the-game">
        <h2 style={H2}>A shared playlist that plays like a game</h2>
        <p style={HAND}>your taste is on the line</p>
        <div style={{ marginTop: 22, display: "flex", flexDirection: "column", gap: 18 }}>
          {PERKS.map((perk) => (
            <div key={perk.title} style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
              <TitleIcon name={perk.icon} color={perk.ink} size={40} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 style={{ margin: 0, fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 18 }}>
                  {perk.title}
                </h3>
                <p style={{ ...BODY, margin: "4px 0 0" }}>{perk.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section style={SECTION} id="questions">
        <h2 style={H2}>Questions people ask</h2>
        <dl style={{ margin: "22px 0 0" }}>
          {QUESTIONS.map(({ q, a }) => (
            <div
              key={q}
              style={{
                padding: "14px 0",
                borderTop: "1px solid rgba(90, 58, 31, 0.25)",
              }}
            >
              <dt style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 16.5 }}>{q}</dt>
              <dd style={{ ...BODY, margin: "4px 0 0" }}>{a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section style={{ ...SECTION, paddingBottom: 20 }}>
        <div
          style={{
            marginTop: 20,
            border: "2px solid var(--ink)",
            borderRadius: "var(--radius-lg)",
            background: "var(--orange)",
            padding: "26px 22px",
            textAlign: "center",
            boxShadow: "var(--shadow-ink)",
          }}
        >
          <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 22 }}>
            Put it on tonight
          </div>
          {/* Ink, not brown: brown on this orange is 4.1 to 1, which is under
              the line for text this size. */}
          <p style={{ ...BODY, margin: "6px 0 18px", color: "var(--ink)" }}>
            It takes about ten seconds to start a room.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 300, margin: "0 auto" }}>
            <Link
              href="/host/new"
              className="btn btn-ink"
              style={{ padding: "16px 24px", fontSize: 18, textDecoration: "none", textAlign: "center" }}
            >
              Host a room
            </Link>
            <Link
              href="/join"
              className="btn btn-secondary"
              style={{
                padding: "14px 24px",
                fontSize: 16,
                textDecoration: "none",
                textAlign: "center",
                border: "2px solid var(--ink)",
              }}
            >
              Join a room
            </Link>
          </div>
        </div>
      </section>

      <footer
        style={{
          ...SECTION,
          paddingTop: 34,
          paddingBottom: "calc(44px + var(--safe-b))",
          fontSize: 13.5,
          lineHeight: 1.6,
          color: "var(--brown)",
          textAlign: "center",
        }}
      >
        <div>arko is free. No ads, no accounts, nothing to buy.</div>
        <div style={{ marginTop: 6 }}>
          Icons by{" "}
          <a href="https://game-icons.net" rel="noopener noreferrer" style={{ color: "var(--brown)" }}>
            game-icons.net
          </a>
          , used under{" "}
          <a
            href="https://creativecommons.org/licenses/by/3.0/"
            rel="noopener noreferrer"
            style={{ color: "var(--brown)" }}
          >
            CC BY 3.0
          </a>
          .
        </div>
        <div style={{ marginTop: 4 }}>
          Faces by{" "}
          <a href="https://www.dicebear.com" rel="noopener noreferrer" style={{ color: "var(--brown)" }}>
            DiceBear
          </a>
          . Croodles by vijay verma, used under{" "}
          <a
            href="https://creativecommons.org/licenses/by/4.0/"
            rel="noopener noreferrer"
            style={{ color: "var(--brown)" }}
          >
            CC BY 4.0
          </a>
          .
        </div>
      </footer>

      {/* Tells a search engine what this is and answers the questions people
          type in, without making anyone read JSON. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
    </main>
  );
}
