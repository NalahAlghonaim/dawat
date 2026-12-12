import { createHash } from "node:crypto";
import { guestScript } from "../../../../lib/guest-style";
import { publishedInvitation } from "../../../../lib/published-invitation";

export const dynamic = "force-dynamic";
const allowedScript = createHash("sha256").update(guestScript).digest("base64");
const headers = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
  "Content-Security-Policy": `sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox allow-downloads; default-src 'none'; script-src 'sha256-${allowedScript}'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'self'`,
};

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const event = await publishedInvitation(id, true);
  let html = event?.guest_html ?? "";
  html = html.replace(/<script>([\s\S]*?)<\/script>/g, (tag, script: string) => {
    const hash = createHash("sha256").update(script).digest("base64");
    return hash === allowedScript || hash === "7MgcHAVMRznpuD0h8458pszIjgytIquTugIWqh2Wpu8=" || hash === "5bOmH6OTtiA+KANzcFRUnMNuEDk6Zr29mrVx+IkEt7A=" ? "<script>" + guestScript + "</script>" : tag;
  });
  html = html.replace(/<a ([^>]*?)href="([^"]*\/rsvp\/[^"]*)"([^>]*)>/g, (_tag, before: string, href: string, after: string) => {
    const attributes = (before + after).replace(/target="[^"]*"|class="[^"]*"/g, "");
    return '<a class="rsvp-trigger" ' + attributes + ' href="' + href + '">';
  });
  return new Response(html || null, { status: html ? 200 : 404, headers });
}
