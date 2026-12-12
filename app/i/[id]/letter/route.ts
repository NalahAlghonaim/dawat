import { createHash } from "node:crypto";
import { guestScript, guestStyle } from "../../../../lib/guest-style";
import { publishedInvitation } from "../../../../lib/published-invitation";

export const dynamic = "force-dynamic";
const allowedScript = createHash("sha256").update(guestScript).digest("base64");
const headers = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
  "Content-Security-Policy": `sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox allow-downloads; default-src 'none'; script-src 'sha256-${allowedScript}'; style-src 'unsafe-inline'; img-src data:; media-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'self'`,
};

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const event = await publishedInvitation(id, true);
  let html = event?.guest_html ?? "";
  let recognised = false;
  html = html.replace(/<script>([\s\S]*?)<\/script>/g, (tag, script: string) => {
    const hash = createHash("sha256").update(script).digest("base64");
    const known = hash === allowedScript || hash === "8UPyTuMdDIHtc1EUrfRSnhZIlOvTpAeSZuG7YEBD4w8=" || hash === "7MgcHAVMRznpuD0h8458pszIjgytIquTugIWqh2Wpu8=" || hash === "5bOmH6OTtiA+KANzcFRUnMNuEDk6Zr29mrVx+IkEt7A=";
    if (known) recognised = true;
    return known ? "<script>" + guestScript + "</script>" : tag;
  });
  if (recognised) {
    html = html.replace(/(<style>:root\{[^}]*\})[\s\S]*?<\/style>/, (_style, variables: string) => variables + guestStyle + "</style>");
    html = html.replace(/(<span class="mail" aria-hidden="true">)(<span class="note">[\s\S]*?<\/span>)(<span class="lid">)/, '$1<span class="paper-slot">$2</span>$3');
  }
  html = html.replace(/<a ([^>]*?)href="([^"]*\/rsvp\/[^"]*)"([^>]*)>/g, (_tag, before: string, href: string, after: string) => {
    const attributes = (before + after).replace(/target="[^"]*"|class="[^"]*"/g, "");
    return '<a class="rsvp-trigger" ' + attributes + ' href="' + href + '">';
  });
  return new Response(html || null, { status: html ? 200 : 404, headers });
}
