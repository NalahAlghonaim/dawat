import type { MetadataRoute } from "next";
import { siteOrigin } from "../lib/site";

// Guest pages and accounts stay out of search results.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/account", "/guests", "/api/", "/g/", "/i/", "/rsvp/", "/sign-in"] }],
    sitemap: siteOrigin() + "/sitemap.xml",
  };
}
