import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Patrick_Hand } from "next/font/google";
import "./globals.css";
import { Seasonal } from "@/components/Seasonal";
import { IconSprite } from "@/components/IconSprite";
import { PressPop } from "@/components/PressPop";
import { SITE_URL } from "@/lib/format";

// One family for the running text and the headings both. The original
// Atkinson Hyperlegible stops at 700 and the display weight here is 800
// nearly everywhere, so this is the Next cut, which goes to 800 and ships
// as one variable file rather than five static ones.
const atkinson = Atkinson_Hyperlegible_Next({
  variable: "--font-atkinson",
  subsets: ["latin"],
});

const patrickHand = Patrick_Hand({
  variable: "--font-patrick",
  subsets: ["latin"],
  weight: ["400"],
});

export const metadata: Metadata = {
  // Every relative URL in any page's metadata resolves against this, which
  // is what makes an unfurled link show a picture instead of nothing.
  metadataBase: new URL(SITE_URL),
  title: {
    default: "arko — the shared playlist app the whole room votes on",
    template: "%s · arko",
  },
  description:
    "Everyone adds songs from their own phone and the room votes the bad ones off. Free, no app, no sign up.",
  applicationName: "arko",
  openGraph: {
    type: "website",
    siteName: "arko",
    url: SITE_URL,
    title: "arko — the shared playlist app the whole room votes on",
    description:
      "Everyone adds songs from their own phone and the room votes the bad ones off. Free, no app, no sign up.",
  },
  twitter: {
    card: "summary_large_image",
    title: "arko — the shared playlist app the whole room votes on",
    description:
      "Everyone adds songs from their own phone and the room votes the bad ones off. Free, no app, no sign up.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // exposes env(safe-area-inset-*) so pinned controls clear the home indicator
  viewportFit: "cover",
  themeColor: "#FAF1E4",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${atkinson.variable} ${patrickHand.variable}`}
    >
      <body>
        {children}
        <PressPop />
        <Seasonal />
        <IconSprite />
      </body>
    </html>
  );
}
