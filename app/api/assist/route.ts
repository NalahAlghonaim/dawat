import { requestDatabase } from "../../../lib/supabase/server";
import { writeMessage, writerAvailable, writerKinds, writerTones, type WriterKind, type WriterTone } from "../../../lib/nebius-writer";

export const runtime = "nodejs";
export const maxDuration = 30;

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET() {
  return json({ available: writerAvailable(), provider: "Nebius Token Factory" });
}

// Writes a message for the host with Nebius Token Factory. Signed-in hosts and guests both count against a daily allowance.
export async function POST(request: Request) {
  if (!writerAvailable()) return json({ error: "unavailable" }, 503);
  const database = requestDatabase(request);
  if (!database) return json({ error: "sign_in_required" }, 401);
  const { data: { user } } = await database.auth.getUser(request.headers.get("authorization")!.slice(7));
  if (!user) return json({ error: "sign_in_required" }, 401);
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const kind = writerKinds.includes(body?.kind as WriterKind) ? body!.kind as WriterKind : null;
  const tone = writerTones.includes(body?.tone as WriterTone) ? body!.tone as WriterTone : "warm";
  const language = body?.language === "ar" || body?.language === "en" ? body.language : null;
  const channel = body?.channel === "email" || body?.channel === "whatsapp" || body?.channel === "links" ? body.channel : "whatsapp";
  if (!kind || !language) return json({ error: "invalid_request" }, 400);
  const title = String(body?.title ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
  const notes = String(body?.notes ?? "").trim().slice(0, 500);
  const allowance = await database.rpc("reserve_assist");
  if (allowance.error && user.is_anonymous && /assist_quota/.test(allowance.error.message)) return json({ error: "guest_limit_reached" }, 429);
  if (allowance.error) return json({ error: /assist_quota/.test(allowance.error.message) ? "assist_quota" : "assist_setup" }, /assist_quota/.test(allowance.error.message) ? 429 : 503);
  try {
    const result = await writeMessage({ kind, tone, language, title, notes, channel }, AbortSignal.any([request.signal, AbortSignal.timeout(26000)]));
    return json({ ...result, remaining: allowance.data });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "writer_failed";
    const problems = error && typeof error === "object" && "problems" in error ? error.problems : undefined;
    console.error("Writer request failed", reason, problems);
    return json({ error: "writer_failed", reason: reason.slice(0, 60) }, 502);
  }
}
