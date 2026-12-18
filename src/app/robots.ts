import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/format";

/**
 * Rooms are not for crawling. A room page is useless without a membership,
 * it disappears six hours after the music stops, and a search result for
 * somebody's party is nobody's idea of a good time.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/room/", "/host/", "/handover", "/api/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
