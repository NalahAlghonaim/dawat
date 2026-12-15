import { cache } from "react";
import { headers } from "next/headers";
import type { Language } from "./invitation";
import { validInvitationId } from "./invitation-links";

type PublicInvite = { title: string; language: Language; guest_html?: string };
export type GuestInvite = {
  invitation: string; title: string; language: Language;
  prefix?: string | null; first_name: string | null; last_name: string | null; name: string;
  max_plus_ones: number; attending: boolean | null; plus_ones: number; replied_at: string | null; closed: boolean;
};

function database() {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!base || !key) throw Error("missing database configuration");
  return { base, key };
}

// Calls a public database function. "missing" means the newest migration has not been run yet.
async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T | null | "missing"> {
  const { base, key } = database();
  const response = await fetch(new URL("/rest/v1/rpc/" + name, base), {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify(args),
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (response.status === 404) {
    const body = await response.json().catch(() => null) as { code?: string } | null;
    if (body?.code === "PGRST202") return "missing";
  }
  if (!response.ok) throw Error("guest page unavailable");
  return await response.json() as T | null;
}

async function legacyInvitation(id: string, withPage: boolean): Promise<PublicInvite | null> {
  const { base, key } = database();
  const url = new URL("/rest/v1/invitations", base);
  url.searchParams.set("select", withPage ? "title,language,guest_html" : "title,language");
  url.searchParams.set("id", "eq." + id);
  url.searchParams.set("published", "eq.true");
  const response = await fetch(url, { headers: { apikey: key }, cache: "no-store", signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw Error("guest page unavailable");
  const [event] = await response.json() as PublicInvite[];
  return event ?? null;
}

export const publishedInvitation = cache(async (id: string, withPage = false): Promise<PublicInvite | null> => {
  if (!validInvitationId(id)) return null;
  const [summary, page] = await Promise.all([
    rpc<{ title: string; language: Language }>("invitation_summary", { p_invitation: id }),
    withPage ? rpc<string>("invitation_page", { p_invitation: id }) : Promise.resolve(null),
  ]);
  if (summary === "missing" || page === "missing") return legacyInvitation(id, withPage);
  if (!summary) return null;
  return { title: summary.title, language: summary.language, ...(withPage && page ? { guest_html: page } : {}) };
});

const token = /^[0-9a-f]{32}$/;
export function validGuestToken(value: string) {
  return token.test(value);
}

export const guestInvitation = cache(async (value: string): Promise<GuestInvite | null> => {
  if (!validGuestToken(value)) return null;
  const result = await rpc<GuestInvite>("guest_invitation", { p_token: value });
  return result === "missing" ? null : result;
});

export async function guestLetter(value: string) {
  if (!validGuestToken(value)) return null;
  const result = await rpc<{ html: string; prefix?: string | null; first_name: string | null; last_name: string | null; name: string }>("guest_page", { p_token: value });
  return result === "missing" ? null : result;
}

export async function publicOrigin() {
  const host = (await headers()).get("host");
  if (host && /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host)) return "http://" + host;
  const domain = process.env.VERCEL_ENV === "preview" ? process.env.VERCEL_URL : process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return "https://" + (domain || "dawat-pi-nine.vercel.app");
}
