import { fontGuide, fontKeys } from "./fonts";
import { stickerGroups } from "./library-index";
import { musicCatalogue, music } from "./music";
import { validDate, type Facts } from "./invitation";
import type { Brief } from "./generation";
import {
  borders, enters, envelopeStyles, filters, gradients, loops, masks, openings, ornaments, paperShapes, parseScene, seals,
  textEffects, textFields, textures, type Scene,
} from "./scene";

// The AI designer never paints pixels. It reads the brief and the inspiration images,
// then composes the invitation from Dawat's own library, so every piece stays editable.

const catalogue = stickerGroups.map(group => group.key === "icons"
  ? "line icons (id = i-NAME-line | i-NAME-solid | i-NAME-duo, tintable): " + Array.from(new Set((group.ids as readonly string[]).map(id => id.replace(/^i-|-(line|solid|duo)$/g, "")))).join(" ")
  : group.en + " (id = c-NAME): " + (group.ids as readonly string[]).map(id => id.slice(2)).join(" ")).join("\n");

const system = `You are the lead designer at Dawat, an invitation studio for Saudi and Gulf hosts and everyone else.
You compose ONE portrait invitation (540 wide × 960 tall, origin top-left) entirely from Dawat's own building blocks. You cannot paint images: you build the design from paper, textures, borders, ornaments, stickers, photos the host uploaded, and typography. The host will edit every piece afterwards, so make clean, deliberate layers.

STUDY THE INSPIRATION FIRST. Before designing, identify from the images: era and aesthetic (e.g. Y2K collage, 90s scrapbook, art deco, minimal editorial, Najdi heritage, 70s groovy, cottagecore, neon club, luxury marble, kids cartoon), the palette (exact hex colours), textures, framing devices (retro OS windows, polaroids, arches, tickets, checker strips, lace), density (sparse vs busy collage), typography mood, and the motifs (butterflies, cherries, phones, chrome stars, flowers, cars...). Then recreate that vibe with our pieces. A busy Y2K collage inspiration must become a busy, layered Y2K collage (holo or gradient paper, a retro window holding the text, chrome or pixel type, 10+ stickers like butterflies, cherries, sparkles, phones, discs, hearts, tilted at angles), not a plain card. A minimal inspiration should stay minimal. Never copy text, names or logos from inspiration images.

OUTPUT: only one JSON object, no markdown, with this shape:
{
 "styleName": string,
 "facts": {"title","names","wording","date","time","venue"},
 "bg": {"colour","colour2","gradient","angle","texture","textureColour","textureStrength","shape","border","borderColour","borderInset","borderWidth","photo"?, "photoOpacity"?},
 "envelope": {"style","colour","liner","linerTexture","seal","sealColour","monogram"},
 "opening": string, "desk": hex (the page colour around the card),
 "musicTrack": string,
 "layers": [ ...bottom to top... ]
}
Layer common keys: "kind", "x","y" (CENTRE), "w","h", "rotation" (deg), "opacity" (0-1), "shadow" (bool), "flip" (bool), "motion": {"enter","loop","delay","duration","glow"}.
- text: "text" (free text) OR "field" (one of ${textFields.join(", ")}) which shows that fact; "font", "size" (px, the max; text shrinks to fit w × h), "colour", "colour2" (effect accent), "align" (start|center|end), "bold", "italic", "spacing" (letter spacing px, Latin only), "line" (line height 1-2), "upper", "effect", "curve" (-100..100 arc, Latin single line only).
- Free text may contain the magic fields {first_name}, {last_name} or {name}. Each guest's personal link fills in their own name. Add one, usually a short greeting such as "Dear {first_name}", only when the brief asks for named or personal invitations.
- sticker: "asset" (an id from the catalogue below), optional "tint" hex (turns it one-colour; omit to keep full colour).
- ornament: "shape", "colour", "colour2", "stroke" (line width, 0 = auto), "fill" (bool).
- photo: "src": "ref:N" (the host's Nth image, ONLY if the host asks to put that photo in the invitation, e.g. a photo of the person), "mask", "filter", "frame" (hex border, optional), "fit" (cover|contain).

ALLOWED VALUES
fonts: ${fontKeys.join(", ")}
font moods:
${fontGuide}
text effects: ${textEffects.join(", ")} (foil = metallic of colour; chrome = silver; neon = glowing tube of colour; sticker = thick colour2 outline; retro/extrude = offset shadow in colour2; highlight = marker behind text in colour2)
ornament shapes: ${ornaments.join(", ")} (window = retro OS window, colour = title bar, colour2 = body; polaroid/tape/brush/ticket/tag/bubble/banner for collage; frame-* are outlines; laurel/flourish/divider/swirl/corner/rosette are classic stationery ornaments; lantern/dome/palm/dallah/geometric/crescent/star8 are Gulf and Islamic motifs; confetti/halftone/checker/stripes/sunburst are textured accents)
photo masks: ${masks.join(", ")}; photo filters: ${filters.join(", ")}
paper textures: ${textures.join(", ")}; gradients: ${gradients.join(", ")}; paper shapes: ${paperShapes.join(", ")}
borders: ${borders.join(", ")}
envelope styles: ${envelopeStyles.join(", ")}; seals: ${seals.join(", ")}; openings: ${openings.join(", ")} (envelope = card slides from an envelope; unfold/gatefold = folded card opens; curtain; reveal = card rises; build = card builds in)
enter animations: ${enters.join(", ")}; loop animations: ${loops.join(", ")}

STICKER CATALOGUE (Fluent emoji style colour stickers and Phosphor line icons):
${catalogue}

DESIGN RULES
- Always include text layers bound to the facts you filled: names (the hero, largest), title, wording, date, time, venue. You may add short extra text (e.g. "SAVE THE DATE", "dress code: Y2K") when it fits the brief.
- Hierarchy: one hero (names), one supporting heading, readable body (body text 15-20px, never below 13px). Keep all text inside x 28..512 and y 28..932 and off busy stickers. Ensure strong contrast between text and what is behind it; put text on a calm panel (window, polaroid, bubble, rect or pill ornament) when the background is busy.
- Compose with intent: balance, a clear focal area, consistent palette of 3-5 colours from the inspiration, deliberate rotation for collage styles, symmetry for formal styles. 8-28 layers. Decorations may overlap card edges slightly.
- Arabic text uses Arabic-capable fonts (classic, kufi, ruqaa, rakkas, playful, cairo, display, rounded, serif, deco, neon, groovy, marker all fall back to Arabic faces). Latin-only display fonts are fine for English.
- Motion: stagger entrances (delay 0-3s) from background to hero to details; loops sparingly on decorations (float, sway, twinkle, spin for discs and stars). For image-only output use enter "none" and loop "none" everywhere.
- Wording: write in the invitation language. Arabic reads like natural Saudi white-dialect event stationery, warm, addressing guests in the plural (gender-neutral). Use facts only from the host's brief. Unknown names, dates, times or venues stay "" with no placeholders. date is YYYY-MM-DD (resolve relative dates from referenceDate), time is HH:MM 24h.
- musicTrack: one id from the music catalogue that suits the mood, or "silent".`;

type Usage = { model: string; latencyMs: number; inputTokens: number; outputTokens: number; cacheWriteTokens: number; cacheReadTokens: number };

async function ask(content: unknown[], model: string, signal: AbortSignal) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw Error("provider_credentials");
  const start = performance.now();
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "Content-Type": "application/json" },
    body: JSON.stringify({
      model, max_tokens: 12000,
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content }],
    }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(170000)]),
  });
  if (!response.ok) {
    const failure = await response.json().catch(() => null);
    const message = typeof failure?.error?.message === "string" ? failure.error.message : "";
    const code = /credit|balance|billing|payment/i.test(message) ? "billing"
      : response.status === 401 || response.status === 403 ? "provider_credentials"
      : response.status === 404 ? "provider_model"
      : response.status === 429 || response.status === 529 ? "busy"
      : response.status === 400 ? "provider_request" : "provider_unavailable";
    throw Object.assign(Error(code), { status: response.status, providerMessage: message.replaceAll(key, "[redacted]").slice(0, 600) });
  }
  const result = await response.json();
  if (result.stop_reason === "max_tokens") throw Error("design_truncated");
  const text: string = (result.content ?? []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("");
  const u = result.usage ?? {};
  const usage: Usage = {
    model: String(result.model), latencyMs: Math.round(performance.now() - start),
    inputTokens: u.input_tokens ?? 0, outputTokens: u.output_tokens ?? 0,
    cacheWriteTokens: u.cache_creation_input_tokens ?? 0, cacheReadTokens: u.cache_read_input_tokens ?? 0,
  };
  const first = text.indexOf("{"), last = text.lastIndexOf("}");
  if (first < 0 || last <= first) throw Error("schema");
  return { data: JSON.parse(text.slice(first, last + 1)) as Record<string, unknown>, usage };
}

export async function designScene(brief: Brief, signal: AbortSignal) {
  const model = process.env.ANTHROPIC_SCENE_MODEL || "claude-sonnet-5-5";
  const content: unknown[] = [];
  brief.refs.forEach((r, i) => {
    content.push({ type: "text", text: `Image ${i + 1} (host says: ${r.note || "inspiration"}; use for: ${r.focus})` });
    content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: r.preview.split(",")[1] } });
  });
  content.push({ type: "text", text: JSON.stringify({
    brief: brief.prompt, invitationLanguage: brief.language, output: brief.format ?? "web", guestTone: brief.tone ?? "plural",
    referenceDate: new Date().toISOString().slice(0, 10),
    musicCatalogue: musicCatalogue.map(t => ({ id: t.id, title: t.title, moods: t.moods, occasions: t.occasions })),
  }) });
  let attempt;
  try {
    attempt = await ask(content, model, signal);
  } catch (error) {
    if (!(error instanceof SyntaxError) && !(error instanceof Error && error.message === "schema")) throw error;
    attempt = await ask(content, model, signal);
  }
  const { data, usage } = attempt;
  const scene = parseScene(data);
  if (!scene || scene.layers.length < 3) throw Error("schema");
  scene.style = typeof data.styleName === "string" ? data.styleName.slice(0, 60) : undefined;
  const f = (data.facts && typeof data.facts === "object" ? data.facts : {}) as Record<string, unknown>;
  const s = (k: string, max: number) => typeof f[k] === "string" ? (f[k] as string).slice(0, max) : "";
  const facts: Facts = {
    title: s("title", 56), names: s("names", 80), wording: s("wording", 220),
    date: validDate(s("date", 10)) ? s("date", 10) : "", time: /^([01]\d|2[0-3]):[0-5]\d$/.test(s("time", 5)) ? s("time", 5) : "",
    venue: s("venue", 110),
    rsvp: brief.prompt.match(/[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+/i)?.[0].slice(0, 120) ?? "",
  };
  if (brief.format === "image") for (const layer of scene.layers) layer.motion = { ...layer.motion, enter: "none", loop: "none" };
  const track = typeof data.musicTrack === "string" && (data.musicTrack === "silent" || music.some(t => t.id === data.musicTrack)) ? data.musicTrack : undefined;
  return { scene: scene as Scene, facts, usage, musicTrack: track };
}
