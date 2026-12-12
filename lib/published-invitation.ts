import { cache } from "react";
import { headers } from "next/headers";
import type { Language } from "./invitation";
import { validInvitationId } from "./invitation-links";

type PublicInvite = { title: string; language: Language; guest_html?: string };

export const publishedInvitation = cache(async (id: string, withPage = false): Promise<PublicInvite | null> => {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!validInvitationId(id)) return null;
  if (!base || !key) throw Error("missing database configuration");
  const url = new URL("/rest/v1/invitations", base);
  url.searchParams.set("select", withPage ? "title,language,guest_html" : "title,language");
  url.searchParams.set("id", "eq." + id);
  url.searchParams.set("published", "eq.true");
  const response = await fetch(url, { headers: { apikey: key }, cache: "no-store", signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw Error("guest page unavailable");
  const [event] = await response.json() as PublicInvite[];
  return event ?? null;
});

export async function publicOrigin() {
  const host = (await headers()).get("host");
  if (host && /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host)) return "http://" + host;
  const domain = process.env.VERCEL_ENV === "preview" ? process.env.VERCEL_URL : process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return "https://" + (domain || "dawat-pi-nine.vercel.app");
}
