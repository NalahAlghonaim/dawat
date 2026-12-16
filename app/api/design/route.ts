import {
  parseBrief,
  designInvitation,
  createIllustration,
} from "../../../lib/generation";
import { designWithClaude } from "../../../lib/claude-design";
import { designScene } from "../../../lib/scene-ai";
import type { VisualArtifact } from "../../../lib/artifacts";
import { requestDatabase } from "../../../lib/supabase/server";
import { createHash } from "node:crypto";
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
  return { designer, nebius, provider, limitsEnabled: process.env.DAWAT_GENERATION_LIMITS_ENABLED !== "false" };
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
  if (input.illustration && !process.env.OPENAI_API_KEY && process.env.DAWAT_LEGACY_DESIGNER === "true")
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
  let trial = false;
  if (paid) {
    const { data: { user } } = database
      ? await database.auth.getUser(req.headers.get("authorization")!.slice(7)).catch(() => ({ data: { user: null } }))
      : { data: { user: null } };
    if (!user || user.is_anonymous || !user.email_confirmed_at) {
      // Visitors without an account get one free design a day from the library designer, with no generated images.
      const trialable = provider === "claude" && process.env.DAWAT_LEGACY_DESIGNER !== "true" && !input.illustration;
      if (!trialable) return json({ error: "sign_in" }, 401);
      if (!(await reserveTrial(req, user?.is_anonymous ? user.id : null))) return json({ error: "trial_used" }, 429);
      trial = true;
    } else if (cloud.limitsEnabled) {
      const reservation = await database!.rpc("reserve_generation", { p_request: requestId, p_images: 0 });
      if (reservation.error) return json({
        error: /quota|daily_budget/.test(reservation.error.message) ? "quota" : "release_setup",
      }, /quota|daily_budget/.test(reservation.error.message) ? 429 : 503);
      allowance = reservation.data;
    }
  }
  try {
    const signal = AbortSignal.any([req.signal, AbortSignal.timeout(275000)]);
    if (provider === "claude" && process.env.DAWAT_LEGACY_DESIGNER !== "true") {
      // Library designer: Claude reads the brief and inspiration and builds an editable scene from Dawat's own pieces.
      const result = await designScene(input, signal);
      return json({
        trial,
        scene: result.scene,
        facts: result.facts,
        musicTrack: result.musicTrack,
        proof: null,
        designProof: result.usage,
        allowance,
        warning: null,
        motionWarning: false,
      });
    }
    const generated = provider === "claude"
      ? await designWithClaude(input, signal)
      : { ...await designInvitation({ ...input, localOnly: provider === "local" }, signal), designProof: null, artifacts: [] as VisualArtifact[], generatePaper: input.illustration, opening: undefined, musicTrack: undefined, videoSeconds: undefined };
    const { design, facts, proof, designProof, artifacts, generatePaper, opening, musicTrack, videoSeconds } = generated;
    let artwork = null;
    let foreground: string | undefined;
    let warning: "art" | null = null;
    let motionWarning = false;
    let artStatus: number | null = null;
    if (input.illustration) {
      try {
        const imageArtifacts = artifacts.filter(artifact => artifact.kind === "image");
        const images = (generatePaper ? 1 : 0) + imageArtifacts.length;
        if (cloud.limitsEnabled && images > 0) {
          const budget = await database!.rpc("reserve_images", { p_request: requestId, p_images: images });
          if (budget.error) throw Error("image_quota");
          if (allowance) allowance.imagesRemaining -= images;
        }
        const jobs: (() => Promise<void>)[] = [
          ...(generatePaper ? [async () => {
            try { artwork = await createIllustration(input, design, signal); }
            catch { warning = "art"; }
          }] : []),
          ...imageArtifacts.map(artifact => async () => {
            try { artifact.image = await createIllustration(input, design, signal, "foreground", artifact); }
            catch { artifact.hidden = true; motionWarning = true; }
          }),
        ];
        for (let index = 0; index < jobs.length; index += 2) {
          await Promise.all(jobs.slice(index, index + 2).map(job => job()));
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
    const reason = error instanceof Error ? error.message : "generation";
    const known = ["billing", "provider_credentials", "provider_model", "provider_request", "provider_unavailable", "busy", "design_truncated", "design_incomplete"];
    const code = upstream === 402 ? "billing" : known.includes(reason) ? reason : "generation";
    const validation = ["schema", "artifact", "artifact_limit", "design_style", "design_music", "composition", "composition_overlap", "composition_fields", "art_direction", "designer_usage"];
    const diagnostic = validation.includes(reason) ? reason
      : error && typeof error === "object" && "diagnostic" in error && typeof error.diagnostic === "string" ? error.diagnostic : undefined;
    const providerMessage = error && typeof error === "object" && "providerMessage" in error && typeof error.providerMessage === "string" ? error.providerMessage : undefined;
    console.error("Design request failed", { provider, code, upstream, diagnostic, providerMessage });
    return json({ error: code, upstream, ...(process.env.NODE_ENV === "development" ? { diagnostic, detail: providerMessage } : {}) }, 503);
  }
}

// Counts a visitor by a salted hash of their connection, so the database never stores the address.
// A guest session is counted by its own id, so testers sharing one network (like a hackathon venue) each get a try.
async function reserveTrial(req: Request, guestId: string | null) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return false;
  const address = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const salt = process.env.DAWAT_TRIAL_SALT ?? process.env.ANTHROPIC_API_KEY ?? key;
  const subject = createHash("sha256").update(salt + "|" + (guestId ?? address) + "|" + new Date().toISOString().slice(0, 10)).digest("hex");
  const response = await fetch(new URL("/rest/v1/rpc/reserve_trial", url), {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify({ p_subject: subject }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  return !!response?.ok && (await response.json().catch(() => false)) === true;
}
