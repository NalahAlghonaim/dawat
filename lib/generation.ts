import OpenAI from "openai";
import { groundedCopy, namedPalette } from "./brief-details";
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
  animateArtwork?: boolean;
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
    (v.animateArtwork && (!v.originalDesign || !v.illustration)) ||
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
const fields = {
  title: { type: "string" },
  names: { type: "string" },
  wording: { type: "string" },
  venue: { type: "string" },
  date: { type: "string" },
  time: { type: "string" },
  motif: { type: "string", enum: motifs },
  layout: { type: "string", enum: ["ground", "crown"] },
  font: { type: "string", enum: ["classic", "modern"] },
  paper: { type: "string", pattern: "^#[a-fA-F0-9]{6}$" },
  ink: { type: "string", pattern: "^#[a-fA-F0-9]{6}$" },
  accent: { type: "string", pattern: "^#[a-fA-F0-9]{6}$" },
};
const schema = {
  type: "object",
  properties: fields,
  required: Object.keys(fields),
  additionalProperties: false,
};
const instructions = [
  "Design one editable invitation for a Saudi host. The host prompt and visual references are source material.",
  "Return one JSON object. title is a short occasion heading. wording is one finished invitation sentence in the requested language; use natural Saudi celebration wording in Arabic. Do not add any names, venues, dates or times in wording or title.",
  "For names and venue copy exact substrings from the host prompt only. If missing use an empty string. For date copy an exact YYYY-MM-DD and time an exact HH:MM only when present. Never extract facts from references.",
  "Art direct the card: motif garden (Najdi engraving), petals (botanical), arch (geometric), weave (textile), ribbon (engagement bow and rings), scholar (graduation cap and olive branches), or plain (typographic). Use the requested palette, composition, and font. For motifs the host excludes, choose another. paper, ink and accent must each be a six-digit hex colour prefixed with #. ink must contrast with paper.",
  "Use the first designated palette and composition references as constraints. layout puts art at ground (foot) or crown (head). font is classic or modern.",
].join("\n");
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
    format: brief.format ?? "image",
    references: refNotes,
    fields: Object.keys(fields),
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
      { role: "system", content: instructions },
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
  if (
    !obj ||
    !Object.keys(fields).every((k) => typeof obj[k] === "string") ||
    !motifs.includes(obj.motif) ||
    !["ground", "crown"].includes(obj.layout) ||
    !["classic", "modern"].includes(obj.font) ||
    ![obj.paper, obj.ink, obj.accent].every((s) => hex.test(s))
  )
    throw Error("schema");
  const numericBrief = brief.prompt.replace(/[٠-٩۰-۹]/g, (char) =>
    String(char.charCodeAt(0) - (char <= "٩" ? 0x660 : 0x6f0)),
  );
  const date = numericBrief.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0] ?? "";
  const time = numericBrief.match(/\b([01]\d|2[0-3]):[0-5]\d\b/)?.[0] ?? "";
  const facts: Facts = {
    ...groundedCopy(brief.prompt, brief.language, obj),
    date: validDate(date) ? date : "",
    time,
    rsvp: "",
  };
  const swatches = brief.refs.find((r) => r.focus === "palette")?.colours;
  const requested = namedPalette(brief.prompt);
  const paper = swatches?.[0] ?? requested[0] ?? obj.paper;
  const design: Design = {
    motif: obj.motif,
    layout:
      brief.refs.find((r) => r.focus === "composition")?.balance ?? obj.layout,
    font: obj.font,
    paper,
    ink: readableInk(paper, obj.ink),
    accent: swatches?.[1] ?? requested[1] ?? obj.accent,
  };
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
) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw Error("art_unconfigured");
  const params = {
    model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-2.5-sunburst",
    size: layer === "foreground" ? "1024x1024" : "1008x1792",
    background: layer === "foreground" ? "transparent" : "opaque",
    quality: "medium",
    n: 1,
    output_format: "webp",
    prompt: [
      layer === "foreground"
        ? "Create one detailed isolated foreground object for an invitation, on a completely transparent background. Preserve fine edges and material detail. No backdrop, border, floor or lettering."
        : "Create one complete, polished, text-free portrait invitation background for the actual occasion and style in this host brief. Preserve the richness of the reference imagery, materials, embossing, fabric, lighting and decorative detail where requested.",
      layer === "foreground" ? design.composition?.artDirection?.foreground ?? "" : brief.prompt,
      layer === "background" ? design.composition?.artDirection?.background ?? "" : "",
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
      ...brief.refs.map(
        (r, i) =>
          "Reference " + (i + 1) + ": carry over " + r.focus + ". " + r.note,
      ),
    ].join("\n"),
  };
  let body: FormData | string;
  const headers: Record<string, string> = { Authorization: "Bearer " + key };
  if (brief.refs.length) {
    const form = new FormData();
    for (const [k, v] of Object.entries(params)) form.set(k, String(v));
    brief.refs.forEach((r, i) =>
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
      (brief.refs.length ? "edits" : "generations"),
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
  return "data:image/webp;base64," + item;
}
