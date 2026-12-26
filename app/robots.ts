import { appBaseUrl } from "@/lib/api/v1/baseUrl";
import type { MetadataRoute } from "next";

// APP_URL is read at runtime, not frozen into the build.
export const dynamic = "force-dynamic";

/**
 * Personal pages are not listed: they carry `noindex`, which a crawler can only
 * see if it may fetch the page. The two API paths are needed to render `/newsStory`
 * and `/docs/api`.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/api/news/stories", "/api/v1/openapi.json"],
      disallow: ["/api/", "/admin/"],
    },
    sitemap: `${appBaseUrl()}/sitemap.xml`,
  };
}
