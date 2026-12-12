import { motifTextOffset, parseComposition, type ArtworkMotion, type TextPlacement } from "./composition";
import { groundInvitation, invitationFields, invitationInstructions, type Brief } from "./generation";
import type { Design, Language } from "./invitation";

const styleFields = {
  presentation: { type: "string", enum: ["card", "stationery"] },
  envelopeColour: { type: "string", pattern: "^#[a-fA-F0-9]{6}$" },
  arrangement: { type: "string", enum: ["classic", "editorial", "verse"] },
  finish: { type: "string", enum: ["simple", "frame", "ornament"] },
  textAlign: { type: "string", enum: ["center", "leading", "trailing"] },
  nameSize: { type: "number" },
  textWidth: { type: "number" },
};
const imageFields = {
  referenceDescription: { type: "string" },
  background: { type: "string" },
};
const motionFields = {
  foreground: { type: "string" },
  motion: { type: "string", enum: ["still", "descend", "float", "pulse"] },
  glow: { type: "boolean" },
};
const instructions = [
  invitationInstructions,
  "Inspect the actual pixels before choosing the design. Identify visible objects and their relationship: writing surface, attached border, envelope, flap, seal, backdrop and any separate ornament. Distinguish an object from a printed decoration and distinguish the paper colour from the envelope colour. Infer stationery presentation whenever a card visibly overlaps an envelope, even if the host does not describe it. Respect palette-only references by using their colours only. If multiple references disagree, follow their individual roles and the host notes.",
  "When referenceDescription is requested, describe only the visible materials, colours, border construction, object boundaries and layering relevant to those reference roles in at most 100 words. Do not include names, wording, venues or dates. The image artist receives this description together with the actual reference images. Describe the blank paper as the output asset, keeping the separate envelope out of that asset.",
  "Match the reference literally in visual restraint: keep the same plain areas, ornament density, material and colour relationships. Never invent bows, flowers, gold sprays, ornate frames or textures missing from the reference or host brief. When the reference or brief shows paper emerging from an envelope, choose presentation stationery and set envelopeColour independently from the paper colour. The artwork layer is ONLY the blank paper with its lace or cutwork edges. The app draws and animates the envelope separately. Keep the complete paper rectangle inside the page and reserve its central field for editable type.",
  "You design bilingual Gulf stationery. Combine wording and art direction in this single response. Distinguish language from visual treatment: either language can use any style. Keep event facts grounded in the written host brief. Never borrow personal details or wording from a reference photograph.",
  "Look at each reference and follow its requested role. A palette reference guides the paper, ink and accent. A composition reference guides the relative visual weight at the head or foot, alignment, and scale. A mood reference guides materials, finish and ornament. An artwork reference is a host-owned image that will occupy a panel. Respect the individual notes and prioritise the host's explicit preferences.",
  "Use the studio's original ornament collection to express the brief. Combine a motif, a position, a finish and an arrangement with intention. Select plain when the host asks for typography alone. The finish is simple (unframed), frame (hairline border), or ornament (double border with diamond corners). Distinguish a warm, formal invitation from a bright, contemporary gathering through palette, type and composition. Leave enough contrast for fine lettering on a phone.",
  "Arrangements: classic centres the occasion above the prominent names, then wording and event details. Editorial uses leading-edge alignment, generous space, and date and time on one line. Verse introduces the wording before the names, like a formal Saudi invitation. Choose the best reading order from the actual brief and references. Put the artwork at the head or foot based on the reference composition and protect the writing area.",
  "Art-direct the text independently of the arrangement. Set nameSize between 44 and 78 units on a 540-unit page, and textWidth between 300 and 476. Choose a narrower measure for intimate or multiline typography, and a larger name treatment when the reference emphasizes names. textAlign uses the reading direction of the invitation language.",
  "For moving invitations illustrated with studio ornaments, select ornamentMotion from the written motion direction. Use descend for a suspended object lowering into view, float for gentle drift, and pulse for a breathing effect. Keep it still unless the host asks for motion. Set ornamentGlow only if light is requested.",
  "If a background description is requested, give the image artist a short, concrete description of the material, depth, surface finish, motif, relative scale, ornament density and lighting. Do not put any writing into the artwork. If a foreground is requested, describe a separate transparent foreground object only when supported by the host brief. Exclude that object from the stationary illustration and choose its movement and soft glow only as requested. Use an empty foreground when no separate object suits the brief. Write compact directions and keep decorative detail away from names and event information.",
].join("\n");

function layoutText(design: Design, plan: {
  arrangement: string; textAlign: string; textWidth: number; nameSize: number;
}, language: Language) {
  const top = design.layout === "crown" ? motifTextOffset : 0;
  const editorial = plan.arrangement === "editorial";
  const verse = plan.arrangement === "verse";
  const align = "center";
  const measure = Math.max(300, Math.min(476, plan.textWidth));
  const nameSize = Math.max(44, Math.min(78, plan.nameSize));
  function box(y: number, height: number, size: number, width = measure, x = 270): TextPlacement {
    return { x, y: top + y, width, height, size, align };
  }
  return {
    title: box(90, 52, 23),
    names: box(verse ? 361 : 215, 126, nameSize),
    wording: box(verse ? 212 : 365, 138, 24),
    date: editorial ? box(495, 50, 21, 254, language === "ar" ? 353 : 187) : box(492, 58, 23),
    time: editorial ? box(495, 50, 18, 130, language === "ar" ? 125 : 415) : box(550, 34, 17),
    venue: box(editorial ? 586 : 619, 72, 22),
  };
}

export async function designWithClaude(brief: Brief, signal: AbortSignal) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw Error("designer_unconfigured");
  const animateMotif = !brief.illustration && (brief.format === "web" || brief.format === "video");
  const fields = {
    ...invitationFields,
    ...styleFields,
    ...(animateMotif ? { ornamentMotion: motionFields.motion, ornamentGlow: motionFields.glow } : {}),
    ...(brief.illustration ? imageFields : {}),
    ...(brief.animateArtwork ? motionFields : {}),
  };
  const content: unknown[] = [{
    type: "text",
    text: JSON.stringify({
      host: brief.prompt, language: brief.language, format: brief.format,
      tone: brief.tone ?? "plural",
      references: brief.refs.map(({ focus, note, balance, colours }) => ({ focus, note, balance, colours })),
    }),
  }];
  for (const [index, ref] of brief.refs.entries()) {
    content.push({ type: "text", text: JSON.stringify({
      reference: index + 1, role: ref.focus, hostNote: ref.note,
    }) });
    content.push({
      type: "image",
      source: { type: "base64", media_type: "image/jpeg", data: ref.preview.split(",")[1] },
    });
  }
  const start = performance.now();
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_INVITATION_MODEL || "claude-haiku-5-5",
      max_tokens: brief.illustration ? 1800 : 1100,
      system: [{ type: "text", text: instructions, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content }],
      output_config: {
        effort: "low",
        format: { type: "json_schema", schema: {
          type: "object", properties: fields, required: Object.keys(fields), additionalProperties: false,
        } },
      },
    }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(90000)]),
  });
  if (!response.ok) throw Object.assign(Error("designer"), { status: response.status });
  const result = await response.json();
  if (result.stop_reason !== "end_turn" || typeof result.model !== "string" ||
      !Array.isArray(result.content)) throw Error("designer");
  const text = result.content
    .filter((block: { type: string }) => block.type === "text")
    .map((block: { text: string }) => block.text).join("");
  const plan = JSON.parse(text);
  const { design, facts } = groundInvitation(brief, plan);
  if (!["classic", "editorial", "verse"].includes(plan.arrangement) ||
      !["simple", "frame", "ornament"].includes(plan.finish)) throw Error("design_style");
  design.finish = brief.illustration ? "simple" : plan.finish;
  design.presentation = plan.presentation === "stationery" ? "stationery" : "card";
  design.envelopeColour = /^#[a-f0-9]{6}$/i.test(plan.envelopeColour) ? plan.envelopeColour : design.accent;
  if (animateMotif && ["still", "descend", "float", "pulse"].includes(plan.ornamentMotion)) {
    design.ornamentMotion = plan.ornamentMotion;
    design.ornamentGlow = plan.ornamentGlow === true;
  }
  const motion: ArtworkMotion = {
    kind: brief.animateArtwork ? plan.motion : "still",
    glow: brief.animateArtwork ? plan.glow : false,
    x: 270, y: design.layout === "crown" ? 153 : 800, width: 390, height: 250,
  };
  const composition = {
    text: layoutText(design, plan, brief.language),
    decoration: [],
    useMotif: true,
    artDirection: brief.illustration ? {
      background: [String(plan.referenceDescription ?? "").slice(0, 900), String(plan.background ?? "").slice(0, 1400)].filter(Boolean).join("\n"),
      foreground: brief.animateArtwork ? plan.foreground : "",
      motion,
    } : undefined,
  };
  design.composition = parseComposition(composition);
  const usage = result.usage;
  const cacheWrite = usage?.cache_creation_input_tokens ?? 0;
  const cacheRead = usage?.cache_read_input_tokens ?? 0;
  if (!usage || ![usage.input_tokens, usage.output_tokens, cacheWrite, cacheRead]
    .every(value => Number.isInteger(value) && value >= 0)) throw Error("designer_usage");
  return {
    design, facts, proof: null,
    designProof: {
      model: result.model as string,
      latencyMs: Math.round(performance.now() - start),
      inputTokens: usage.input_tokens as number,
      outputTokens: usage.output_tokens as number,
      cacheWriteTokens: cacheWrite as number,
      cacheReadTokens: cacheRead as number,
    },
  };
}
