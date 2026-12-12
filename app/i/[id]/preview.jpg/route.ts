import { getSharp } from "next/experimental/image-optimizer-transform";
import { publishedInvitation } from "../../../../lib/published-invitation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

function embeddedWebp(tag: string) {
  const match = /\bsrc="data:image\/webp;base64,([A-Za-z0-9+/=]+)"/.exec(tag);
  if (!match) return null;
  const bytes = Buffer.from(match[1], "base64");
  if (bytes.subarray(0, 4).toString() !== "RIFF" || bytes.subarray(8, 12).toString() !== "WEBP") return null;
  return bytes;
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const event = await publishedInvitation(id, true);
    const html = event?.guest_html;
    if (!html) return new Response(null, { status: 404, headers });
    const base = embeddedWebp(html.match(/<img class="poster"[^>]*>/)?.[0] ?? "");
    if (!base) return new Response(null, { status: 404, headers });
    const sharp = getSharp(undefined, undefined);
    const options = { limitInputPixels: 4_000_000 };
    const card = sharp(base, options).resize(450, 800);
    const overlays: { input: Buffer }[] = [];
    for (const match of Array.from(html.matchAll(/<img class="guest-art"[^>]*>/g)).slice(0, 5)) {
      const foreground = embeddedWebp(match[0]);
      if (foreground) overlays.push({ input: await sharp(foreground, options).resize(450, 800).png().toBuffer() });
    }
    if (overlays.length) card.composite(overlays);
    const framed = await card.png().toBuffer();
    const background = /--paper:(#[\da-f]{6})/i.exec(html)?.[1] ?? "#f8f4ee";
    const jpeg = await sharp(framed).extend({ top: 0, bottom: 0, left: 75, right: 75, background }).jpeg({ quality: 78 }).toBuffer();
    return new Response(new Uint8Array(jpeg), { headers: { ...headers, "Content-Type": "image/jpeg" } });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
