import OpenAI from "openai";
import type { VisualArtifact } from "./artifacts";
import { briefSchedule, groundedCopy, namedPalette } from "./brief-details";
import {
  motifs,
  readableInk,
  validDate,
  type Format,
  type Design,
  type Facts,
  type Language,
  type Layout,
  type Proof,
  type GuestTone,
} from "./invitation";
export interface InputRef {
  colours: string[];
  balance: Layout;
  focus: string;
  note: string;
  preview: string;
}
export interface Brief {
  prompt: string;
  language: Language;
  refs: InputRef[];
  format?: Format;
  illustration: boolean;
  localOnly?: boolean;
  originalDesign?: boolean;
  tone?: GuestTone;
  sponsor?: boolean;
  animateArtwork?: boolean;
  maxArtifacts?: number;
}
const hex = /^#[0-9a-f]{6}$/i;
export function parseBrief(value: unknown): Brief | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Brief;
  if (
    typeof v.prompt !== "string" ||
    v.prompt.trim().length < 4 ||
    v.prompt.length > 2000 ||
    !["ar", "en"].includes(v.language) ||
    typeof v.illustration !== "boolean" ||
    (v.localOnly !== undefined && typeof v.localOnly !== "boolean") ||
    (v.originalDesign !== undefined && typeof v.originalDesign !== "boolean") ||
    (v.animateArtwork !== undefined && typeof v.animateArtwork !== "boolean") ||
    (v.tone !== undefined && !["feminine", "masculine", "plural"].includes(v.tone)) ||
    (v.maxArtifacts !== undefined && (!Number.isInteger(v.maxArtifacts) || v.maxArtifacts < 1 || v.maxArtifacts > 5)) ||
    (v.sponsor !== undefined && typeof v.sponsor !== "boolean") ||
    (v.sponsor && v.localOnly) ||
    (v.animateArtwork && !v.illustration) ||
    (v.localOnly && v.originalDesign) ||
    (v.localOnly && v.illustration) ||
    !Array.isArray(v.refs) ||
    v.refs.length > 5
  )
    return null;
  if (v.format !== undefined && !["image", "video", "web"].includes(v.format))
    return null;
  for (const ref of v.refs) {
    if (
      !ref ||
      !Array.isArray(ref.colours) ||
      !ref.colours.length ||
      ref.colours.length > 6 ||
      !ref.colours.every((c) => typeof c === "string" && hex.test(c)) ||
      !["crown", "ground"].includes(ref.balance) ||
      !["palette", "composition", "mood", "artwork"].includes(ref.focus) ||
      typeof ref.note !== "string" ||
      ref.note.length > 200 ||
      typeof ref.preview !== "string" ||
      ref.preview.length > 280000 ||
      !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(ref.preview)
    )
      return null;
  }
  return { ...v, prompt: v.prompt.trim() };
}
export const invitationFields = {
  title: { type: "string" },
  names: { type: "string" },
  wording: { type: "string" },
  venue: { type: "string" },
  date: { type: "string" },
  time: { type: "string" },
  motif: { type: "string", enum: motifs },
  layout: { type: "string", enum: ["ground", "crown"] },
  font: { type: "string", enum: ["classic", "modern", "kufi", "ruqaa"] },
  paper: { type: "string", pattern: "^#[a-fA-F0-9]{6}$" },
  ink: { type: "string", pattern: "^#[a-fA-F0-9]{6}$" },
  accent: { type: "string", pattern: "^#[a-fA-F0-9]{6}$" },
};
const schema = {
  type: "object",
  properties: invitationFields,
  required: Object.keys(invitationFields),
  additionalProperties: false,
};
export const invitationInstructions = [
  "Design one editable invitation for a Saudi host. The host prompt and visual references are source material.",
  "Return one JSON object. title is a short occasion heading. wording is one finished invitation sentence in the requested language; use natural Saudi celebration wording in Arabic. Do not add any names, venues, dates or times in wording or title.",
  "In Arabic the tone specifies the guest being addressed. Feminine addresses one woman (ندعوكِ، حضوركِ), masculine one man (ندعوكَ، حضوركَ), plural a group (ندعوكم، حضوركم). In English use natural, inclusive you. Never infer a person’s gender from a name.",
  "For names and venue copy exact substrings from the host prompt only. If missing use an empty string. For date normalise an explicit complete Gregorian date to YYYY-MM-DD, and an explicit time to HH:MM. Do not guess ambiguous numeric dates or infer a missing year. Never extract facts from references.",
  "Art direct the card: motif garden (Najdi engraving), petals (botanical), arch (geometric), weave (textile), ribbon (engagement bow and rings), scholar (graduation cap and olive branches), jasmine (botanical jasmine spray), chandelier (tiered chandelier with crystal drops), or plain (typographic). Use the requested palette, composition, and font. For motifs the host excludes, choose another. paper, ink and accent must each be a six-digit hex colour prefixed with #. ink must contrast with paper.",
  "Use the first designated palette and composition references as constraints. layout puts art at ground (foot) or crown (head). font selects classic, modern, kufi (geometric display lettering) or ruqaa (calligraphic display lettering).",
].join("\n");
export function groundInvitation(brief: Brief, obj: Record<string, string>, visualPlanning = false) {
  if (
    !obj ||
    !Object.keys(invitationFields).every((k) => typeof obj[k] === "string") ||
    ![obj.paper, obj.ink, obj.accent].every((s) => hex.test(s))
  )
    throw Error("schema");
  const motif = motifs.find(value => value === obj.motif);
  if (!motif || (obj.layout !== "ground" && obj.layout !== "crown") ||
      (obj.font !== "modern" && obj.font !== "classic" && obj.font !== "kufi" && obj.font !== "ruqaa")) throw Error("schema");
  const { date, time } = briefSchedule(brief.prompt);
  const facts: Facts = {
    ...groundedCopy(brief.prompt, brief.language, obj, brief.tone, visualPlanning),
    date: validDate(date) ? date : "",
    time,
    rsvp: brief.prompt.match(/[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+/i)?.[0].slice(0, 120) ?? "",
  };
  const swatches = brief.refs.find((r) => r.focus === "palette")?.colours;
  const requested = namedPalette(brief.prompt);
  const paper = visualPlanning ? obj.paper : swatches?.[0] ?? requested[0] ?? obj.paper;
  const design: Design = {
    motif,
    layout:
      visualPlanning ? obj.layout : brief.refs.find((r) => r.focus === "composition")?.balance ?? obj.layout,
    font: obj.font,
    paper,
    ink: readableInk(paper, obj.ink),
    accent: visualPlanning ? obj.accent : swatches?.[1] ?? requested[1] ?? obj.accent,
  };
  return { facts, design };
}
export async function designInvitation(brief: Brief, signal?: AbortSignal) {
  const remote = Boolean(
    !brief.localOnly && process.env.NEBIUS_API_KEY && process.env.NEBIUS_MODEL_ID,
  );
  const model = remote ? process.env.NEBIUS_MODEL_ID! : "Qwen3-1.7B";
  const refNotes = brief.refs.map(({ colours, balance, focus, note }) => ({
    colours,
    balance,
    focus,
    note,
  }));
  const text = JSON.stringify({
    language: brief.language === "ar" ? "Saudi Arabic" : "English",
    host: brief.prompt,
    tone: brief.tone ?? "plural",
    format: brief.format ?? "image",
    references: refNotes,
    fields: Object.keys(invitationFields),
  });
  const content: string | OpenAI.ChatCompletionContentPart[] =
    remote && process.env.NEBIUS_VISION === "1" && brief.refs.length
      ? [
          { type: "text" as const, text },
          ...brief.refs.map((r) => ({
            type: "image_url" as const,
            image_url: { url: r.preview },
          })),
        ]
      : text;
  const baseURL = remote
    ? (
        process.env.NEBIUS_BASE_URL || "https://api.tokenfactory.nebius.com/v1"
      ).replace(/\/+$/, "")
    : "http://127.0.0.1:8176/v1";
  if (
    remote &&
    !/^https:\/\/api\.tokenfactory(?:\.[a-z0-9-]+)?\.nebius\.com\/v1$/.test(
      baseURL,
    )
  )
    throw Error("Invalid Nebius endpoint");
  const client = new OpenAI({
    apiKey: remote ? process.env.NEBIUS_API_KEY : "local",
    baseURL,
    timeout: remote ? 90000 : 180000,
    maxRetries: 0,
  });
  const start = performance.now();
  const result = await client.chat.completions.create({
    model,
    messages: [
      { role: "system", content: invitationInstructions },
      { role: "user", content },
    ],
    temperature: remote ? 0.35 : 0,
    max_tokens: 420,
    response_format: {
      type: "json_schema",
      json_schema: { name: "invitation", strict: true, schema },
    },
  }, { signal });
  const latencyMs = Math.max(1, Math.round(performance.now() - start));
  const obj = JSON.parse(result.choices?.[0]?.message?.content ?? "null");
  const { design, facts } = groundInvitation(brief, obj);
  const tokens = result.usage?.completion_tokens;
  if (remote && !result.model) throw Error("missing_model");
  const proof: Proof = {
    provider: remote ? "nebius" : "local",
    model: result.model || model,
    latencyMs,
    completionTokens: tokens,
    promptTokens: result.usage?.prompt_tokens,
    tokensPerSec:
      typeof tokens === "number" && Number.isFinite(tokens)
        ? Math.round((tokens * 10000) / latencyMs) / 10
        : null,
  };
  return { facts, design, proof };
}
export async function createIllustration(
  brief: Brief,
  design: Design,
  signal?: AbortSignal,
  layer: "background" | "foreground" = "background",
  artifact?: VisualArtifact,
) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw Error("art_unconfigured");
  const sourceRefs = layer === "foreground" && artifact?.referenceIndex && artifact.referenceIndex <= brief.refs.length
    ? [brief.refs[artifact.referenceIndex - 1]] : brief.refs;
  const params = {
    model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-2.5-sunburst",
    size: layer === "foreground" ? "1024x1024" : "1008x1792",
    background: layer === "foreground" || (design.paperShape && design.paperShape !== "rectangle") ? "transparent" : "opaque",
    quality: "medium",
    n: 1,
    output_format: "webp",
    output_compression: 85,
    prompt: [
      layer === "background" && design.paperShape && design.paperShape !== "rectangle"
        ? "The physical paper silhouette is " + design.paperShape + ". Render only the complete paper, with truly transparent pixels outside its cut edges and through any lace holes. No coloured backdrop, no rectangular mat, no surrounding page. Keep all lace scallops inside the canvas. The paper fills the page with only a small transparent margin."
        : "",
      layer === "foreground"
        ? "Create one detailed isolated foreground object for an invitation, on a completely transparent background. Preserve fine edges and material detail. No backdrop, border, floor or lettering."
        : "Create one complete, polished, text-free portrait invitation background for the actual occasion and style in this host brief. Preserve the richness of the reference imagery, materials, embossing, fabric, lighting and decorative detail where requested.",
      layer === "foreground" ? artifact?.prompt ?? design.composition?.artDirection?.foreground ?? "" : brief.prompt,
      layer === "background" ? design.composition?.artDirection?.background ?? "" : "",
      design.presentation === "stationery" && layer === "background"
        ? "STATIONERY LAYER ONLY. Recreate the reference paper and lace border as a clean straight-on blank card. Exclude the envelope, wax seal, surrounding scenery and props. The app renders a separate moving envelope. Preserve the reference's lace scale, plain centre, scalloped silhouette and material. No added flowers, bows, gold decorations or printed border absent from the reference."
        : "Match the reference ornament density and plain areas. Do not add unrequested flowers, bows, gilding or decorative props.",
      "Reference images guide a new artwork. Never copy names, dates, calligraphy, logos or other writing from them.",
      layer === "background" && brief.animateArtwork && design.composition?.artDirection?.foreground
        ? "This is the stationary scene. Leave out the separately animated featured object described here: " + design.composition.artDirection.foreground
        : "",
      "Use these design colours: " +
        [design.paper, design.ink, design.accent].join(", ") +
        ".",
      layer === "foreground" ? "Keep the complete isolated object inside the square canvas with a small transparent margin." : design.composition
        ? "Create a coherent full-page background around these reserved editable text boxes on a 540 by 960 layout: " +
          JSON.stringify(design.composition.text) +
          ". Keep those rectangles flat, uncluttered and readable in " + design.paper + "."
        : "Concentrate the illustration in the " +
          (design.layout === "ground" ? "bottom" : "top") +
          " third. Leave an uncluttered flat " + design.paper + " field behind all future type.",
      "Create a straight-on stationery asset with the requested material depth and surface relief. Exclude lettering, names, numerals, watermarks, logos, perspective mockups, hands and tables.",
      ...sourceRefs.map(
        (r, i) =>
          "Reference " + (i + 1) + ": carry over " + r.focus + ". " + r.note,
      ),
    ].join("\n"),
  };
  let body: FormData | string;
  const headers: Record<string, string> = { Authorization: "Bearer " + key };
  if (sourceRefs.length) {
    const form = new FormData();
    for (const [k, v] of Object.entries(params)) form.set(k, String(v));
    sourceRefs.forEach((r, i) =>
      form.append(
        "image[]",
        new Blob([Buffer.from(r.preview.split(",")[1], "base64")], {
          type: "image/jpeg",
        }),
        "reference-" + (i + 1) + ".jpg",
      ),
    );
    body = form;
  } else {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(params);
  }
  const response = await fetch(
    "https://api.openai.com/v1/images/" +
      (sourceRefs.length ? "edits" : "generations"),
    { method: "POST", headers, body, signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(180000)]) : AbortSignal.timeout(180000) },
  );
  if (!response.ok) throw Object.assign(Error("art"), { status: response.status });
  const item = (await response.json()).data?.[0]?.b64_json;
  if (
    typeof item !== "string" ||
    !item.startsWith("UklGR") ||
    item.length > 12e6
  )
    throw Error("art");
  const budget = (brief.maxArtifacts ?? 5) > 1 ? (layer === "background" ? 1_200_000 : 600_000) : 3_950_000;
  if (item.length <= budget) return "data:image/webp;base64," + item;
  const { getSharp } = await import("next/experimental/image-optimizer-transform");
  const sharp = getSharp(undefined, undefined);
  const source = Buffer.from(item, "base64");
  for (const width of [1008, 756, 504]) {
    const bytes = await sharp(source, { limitInputPixels: 4_000_000 })
      .resize({ width, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    if (4 * Math.ceil(bytes.length / 3) <= budget)
      return "data:image/webp;base64," + bytes.toString("base64");
  }
  throw Error("art_size");
}
