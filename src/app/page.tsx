import { Logo } from "@/components/Logo";
import { LandingActions } from "@/components/LandingActions";

export default function LandingPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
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
      <div style={{ marginTop: 14, fontSize: 20, lineHeight: 1.45, maxWidth: 320 }}>
        Everyone votes. The room decides what plays next.
      </div>

      <LandingActions />

      <div style={{ marginTop: 28, fontFamily: "var(--font-hand)", fontSize: 16, color: "var(--brown)", maxWidth: 320 }}>
        free, and it works best with everyone in the same room
      </div>
    </main>
  );
}
