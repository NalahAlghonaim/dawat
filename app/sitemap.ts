import type { MetadataRoute } from "next";
import { siteOrigin } from "../lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const site = siteOrigin();
  return ["/", "/studio", "/support", "/privacy"].map(path => ({
    url: site + path,
    changeFrequency: "monthly" as const,
    priority: path === "/" ? 1 : 0.6,
    alternates: { languages: { "ar-SA": site + path + "?lang=ar", en: site + path + "?lang=en" } },
  }));
}
