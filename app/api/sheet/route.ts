import { requestDatabase } from "../../../lib/supabase/server";
import { luxorAvailable, sheetToCsv } from "../../../lib/luxor-sheet";

export const runtime = "nodejs";
export const maxDuration = 60;

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET() {
  return json({ available: luxorAvailable(), provider: "Luxor Sandbox" });
}

// Turns an Excel guest list into CSV inside a Luxor sandbox. Hosts and guests share the helper allowance used by the writer.
export async function POST(request: Request) {
  if (!luxorAvailable()) return json({ error: "unavailable" }, 503);
  const database = requestDatabase(request);
  if (!database) return json({ error: "sign_in_required" }, 401);
  const { data: { user } } = await database.auth.getUser(request.headers.get("authorization")!.slice(7));
  if (!user) return json({ error: "sign_in_required" }, 401);
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return json({ error: "invalid_request" }, 400);
  if (file.size > 2_000_000) return json({ error: "sheet_too_big" }, 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  // Every .xlsx file is a zip archive, which starts with PK.
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) return json({ error: "sheet_unreadable" }, 415);
  const allowance = await database.rpc("reserve_assist");
  if (allowance.error && user.is_anonymous && /assist_quota/.test(allowance.error.message)) return json({ error: "guest_limit_reached" }, 429);
  if (allowance.error) return json({ error: /assist_quota/.test(allowance.error.message) ? "assist_quota" : "assist_setup" }, /assist_quota/.test(allowance.error.message) ? 429 : 503);
  try {
    return json(await sheetToCsv(bytes, AbortSignal.any([request.signal, AbortSignal.timeout(55_000)])));
  } catch (error) {
    const reason = error instanceof Error ? error.message : "sheet_failed";
    console.error("Sheet import failed", reason);
    return json({ error: /^sheet_/.test(reason) ? reason : "sheet_failed" }, 502);
  }
}
