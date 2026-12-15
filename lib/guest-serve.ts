import { createHash } from "node:crypto";
import { guestScript, guestStyle } from "./guest-style";
import { personalise, type MergeValues } from "./merge";

const allowedScript = createHash("sha256").update(guestScript).digest("base64");
// Scripts of earlier releases. Pages published with them get the current script when served.
const known = new Set([
  allowedScript,
  "IO9/fAUxYrJhhId1N42EPLkkuJO2N1tdMkqg0VC3XTI=",
  "11woAT/mW1MTvnSnexWDICcQXrOWNpwRWPZaDnBdzh0=",
  "8UPyTuMdDIHtc1EUrfRSnhZIlOvTpAeSZuG7YEBD4w8=",
  "7MgcHAVMRznpuD0h8458pszIjgytIquTugIWqh2Wpu8=",
  "5bOmH6OTtiA+KANzcFRUnMNuEDk6Zr29mrVx+IkEt7A=",
]);

export function letterResponse(stored: string | null | undefined, request: Request, values: Partial<MergeValues> & { addressee?: string }) {
  const origin = new URL(request.url).origin;
  let html = stored ?? "";
  let recognised = false;
  html = html.replace(/<script>([\s\S]*?)<\/script>/g, (tag, script: string) => {
    const ok = known.has(createHash("sha256").update(script).digest("base64"));
    if (ok) recognised = true;
    return ok ? "<script>" + guestScript + "</script>" : tag;
  });
  if (recognised) {
    html = html.replace(/(<style>:root\{[^}]*\})[\s\S]*?(@font-face[\s\S]*?)?<\/style>/, (_style, variables: string, faces?: string) => variables + guestStyle + (faces ?? "") + "</style>");
    html = html.replace(/(<span class="mail" aria-hidden="true">)(<span class="note">[\s\S]*?<\/span>)(<span class="lid">)/, '$1<span class="paper-slot">$2</span>$3');
  }
  html = html.replace(/<a ([^>]*?)href="([^"]*\/rsvp\/[^"]*)"([^>]*)>/g, (_tag, before: string, href: string, after: string) => {
    const attributes = (before + after).replace(/target="[^"]*"|class="[^"]*"/g, "");
    return '<a class="rsvp-trigger" ' + attributes + ' href="' + href + '">';
  });
  html = personalise(html, values);
  return new Response(html || null, {
    status: html ? 200 : 404,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
      "Content-Security-Policy": `sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox allow-downloads; default-src 'none'; script-src 'sha256-${allowedScript}'; style-src 'unsafe-inline'; img-src data:; media-src data:; font-src ${origin}; base-uri 'none'; form-action 'none'; frame-ancestors 'self'`,
    },
  });
}
