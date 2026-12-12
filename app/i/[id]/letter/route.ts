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
  return new Response(event?.guest_html || null, { status: event?.guest_html ? 200 : 404, headers });
}
