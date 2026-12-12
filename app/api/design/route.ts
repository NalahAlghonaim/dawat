import {
  parseBrief,
  designInvitation,
  createIllustration,
} from "../../../lib/generation";
import { createComposition } from "../../../lib/claude-design";
export const maxDuration = 300;
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const state = { active: false, used: [] as number[] };
function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
export async function GET() {
  const remote = Boolean(process.env.NEBIUS_API_KEY && process.env.NEBIUS_MODEL_ID);
  const localAvailable = !remote || await fetch("http://127.0.0.1:8176/health", {
    cache: "no-store", signal: AbortSignal.timeout(900),
  }).then(response => response.ok).catch(() => false);
  return json({
    provider: remote ? "nebius" : "local",
    localAvailable,
    vision: process.env.NEBIUS_VISION === "1",
    illustration: !!process.env.OPENAI_API_KEY,
    designer: !!process.env.ANTHROPIC_API_KEY,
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
  if (input.originalDesign && !process.env.ANTHROPIC_API_KEY)
    return json({ error: "designer_unconfigured" }, 503);
  if (state.active) return json({ error: "busy" }, 429);
  const paid = Boolean(
    (!input.localOnly && process.env.NEBIUS_API_KEY && process.env.NEBIUS_MODEL_ID) ||
      input.illustration || input.originalDesign,
  );
  state.used = state.used.filter((t) => t > Date.now() - 3600000);
  if (paid && state.used.length >= 8) return json({ error: "quota" }, 429);
  state.active = true;
  if (paid) state.used.push(Date.now());
  try {
    const signal = AbortSignal.any([req.signal, AbortSignal.timeout(275000)]);
    const { design, facts, proof } = await designInvitation(input, signal);
    let artwork = null;
    let foreground: string | undefined;
    let warning: "design" | "art" | "design_art" | null = null;
    let motionWarning = false;
    let artStatus: number | null = null;
    let designStatus: number | null = null;
    let designProof: Awaited<ReturnType<typeof createComposition>>["proof"] | null = null;
    if (input.originalDesign) {
      try {
        const composed = await createComposition(input, design, facts, signal);
        design.composition = composed.composition;
        designProof = composed.proof;
      } catch (error) {
        warning = "design";
        if (error && typeof error === "object" && "status" in error &&
            typeof error.status === "number") designStatus = error.status;
      }
    }
    if (input.illustration) {
      try {
        artwork = await createIllustration(input, design, signal);
        if (input.animateArtwork) {
          if (design.composition?.artDirection?.foreground.trim()) {
            try {
              foreground = await createIllustration(input, design, signal, "foreground");
            } catch { motionWarning = true; }
          } else motionWarning = true;
        }
      } catch (error) {
        warning = warning === "design" ? "design_art" : "art";
        if (error && typeof error === "object" && "status" in error &&
            typeof error.status === "number") artStatus = error.status;
      }
    }
    return json({
      invitation: { language: input.language, design, facts, artwork, foreground },
      proof,
      designProof,
      designStatus,
      warning,
      motionWarning,
      artStatus,
    });
  } catch (error) {
    const upstream = error && typeof error === "object" && "status" in error
      && typeof error.status === "number" ? error.status : undefined;
    return json({ error: upstream === 402 ? "billing" : "generation", upstream }, 503);
  } finally {
    state.active = false;
  }
}
