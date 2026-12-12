import {
  parseBrief,
  designInvitation,
  createIllustration,
} from "../../../lib/generation";
import { designWithClaude } from "../../../lib/claude-design";
import type { VisualArtifact } from "../../../lib/artifacts";
import { requestDatabase } from "../../../lib/supabase/server";
export const maxDuration = 300;
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
function services() {
  const designer = Boolean(process.env.ANTHROPIC_API_KEY);
  const nebius = Boolean(process.env.NEBIUS_API_KEY && process.env.NEBIUS_MODEL_ID);
  const provider = process.env.DAWAT_GENERATION_PROVIDER === "nebius" && nebius
    ? "nebius" : designer ? "claude" : null;
  return { designer, nebius, provider };
}
export async function GET() {
  const cloud = services();
  const localAvailable = !process.env.VERCEL && await fetch("http://127.0.0.1:8176/health", {
    cache: "no-store", signal: AbortSignal.timeout(900),
  }).then(response => response.ok).catch(() => false);
  return json({
    ...cloud,
    provider: cloud.provider ?? (localAvailable ? "local" : "unavailable"),
    localAvailable,
    vision: cloud.provider === "claude" || process.env.NEBIUS_VISION === "1",
    illustration: !!process.env.OPENAI_API_KEY,
  });
}
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (origin) {
    let caller: URL;
    try {
      caller = new URL(origin);
    } catch {
      return json({ error: "origin" }, 403);
    }
    if (
      !["http:", "https:"].includes(caller.protocol) ||
      caller.host !== req.headers.get("host")
    )
      return json({ error: "origin" }, 403);
  }
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return json({ error: "input" }, 415);
  const reader = req.body?.getReader();
  if (!reader) return json({ error: "input" }, 400);
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    length += part.value.byteLength;
    if (length > 1500000) {
      await reader.cancel();
      return json({ error: "size" }, 413);
    }
    chunks.push(part.value);
  }
  let input;
  try {
    input = parseBrief(JSON.parse(Buffer.concat(chunks).toString("utf8")));
  } catch {
    return json({ error: "input" }, 400);
  }
  if (!input) return json({ error: "input" }, 400);
  if (input.illustration && !process.env.OPENAI_API_KEY)
    return json({ error: "art_unconfigured" }, 503);
  const cloud = services();
  const provider = input.localOnly ? "local" : input.sponsor ? "nebius" : cloud.provider ?? "local";
  if ((provider === "nebius" && !cloud.nebius) || (provider === "local" && process.env.VERCEL))
    return json({ error: "unconfigured" }, 503);
  if (input.animateArtwork && provider !== "claude")
    return json({ error: "motion_unavailable" }, 400);
  const database = requestDatabase(req);
  const paid = provider !== "local" || input.illustration;
  const requestId = crypto.randomUUID();
  let allowance: { remaining: number; imagesRemaining: number } | null = null;
  if (paid) {
    if (!database) return json({ error: "sign_in" }, 401);
    const { data: { user }, error } = await database.auth.getUser(req.headers.get("authorization")!.slice(7));
    if (error || !user || user.is_anonymous || !user.email_confirmed_at)
      return json({ error: "sign_in" }, 401);
    const reservation = await database.rpc("reserve_generation", { p_request: requestId, p_images: 0 });
    if (reservation.error) return json({
      error: /quota|daily_budget/.test(reservation.error.message) ? "quota" : "release_setup",
    }, /quota|daily_budget/.test(reservation.error.message) ? 429 : 503);
    allowance = reservation.data;
  }
  try {
    const signal = AbortSignal.any([req.signal, AbortSignal.timeout(275000)]);
    const generated = provider === "claude"
      ? await designWithClaude(input, signal)
      : { ...await designInvitation({ ...input, localOnly: provider === "local" }, signal), designProof: null, artifacts: [] as VisualArtifact[], opening: undefined, musicTrack: undefined, videoSeconds: undefined };
    const { design, facts, proof, designProof, artifacts, opening, musicTrack, videoSeconds } = generated;
    let artwork = null;
    let foreground: string | undefined;
    let warning: "art" | null = null;
    let motionWarning = false;
    let artStatus: number | null = null;
    if (input.illustration) {
      try {
        const images = 1 + artifacts.filter(artifact => artifact.kind === "image").length;
        const budget = await database!.rpc("reserve_images", { p_request: requestId, p_images: images });
        if (budget.error) throw Error("image_quota");
        if (allowance) allowance.imagesRemaining -= images;
        artwork = await createIllustration(input, design, signal);
        for (const artifact of artifacts) {
          if (artifact.kind !== "image") continue;
          try {
            artifact.image = await createIllustration(input, design, signal, "foreground", artifact);
          } catch { artifact.hidden = true; motionWarning = true; }
        }
      } catch (error) {
        warning = "art";
        if (error && typeof error === "object" && "status" in error &&
            typeof error.status === "number") artStatus = error.status;
      }
    }
    return json({
      invitation: { language: input.language, design, facts, artwork, foreground, artifacts, opening },
      musicTrack,
      videoSeconds,
      proof,
      designProof,
      allowance,
      designStatus: null,
      warning,
      motionWarning,
      artStatus,
    });
  } catch (error) {
    const upstream = error && typeof error === "object" && "status" in error
      && typeof error.status === "number" ? error.status : undefined;
    return json({ error: upstream === 402 ? "billing" : "generation", upstream }, 503);
  }
}
