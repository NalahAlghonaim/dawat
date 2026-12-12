import { artifactSchema, parseArtifacts } from "./artifacts";
import { textCompositionSchema, parseComposition, validDrawingPath, type ArtworkMotion } from "./composition";
import { groundInvitation, invitationFields, invitationInstructions, type Brief } from "./generation";
import { musicCatalogue, music } from "./music";
import { readableInk } from "./invitation";

const styleFields = {
  opening: { type: "string", enum: ["envelope", "reveal", "curtain", "build"] },
  text: textCompositionSchema,
  visualStudy: { type: "string" },
  musicTrack: { type: "string", enum: ["silent", ...music.map(track => track.id)] },
  videoSeconds: { type: "integer", enum: [10, 14, 20] },
  paperShape: { type: "string", enum: ["rectangle", "rounded", "arch", "scalloped", "custom"] },
  paperPath: { type: "string" },
  presentation: { type: "string", enum: ["card", "stationery"] },
  envelopeColour: { type: "string", pattern: "^#[a-fA-F0-9]{6}$" },
  finish: { type: "string", enum: ["simple", "frame", "ornament"] },
};
const imageFields = {
  referenceDescription: { type: "string" },
  background: { type: "string" },
};
const motionFields = {
  motion: { type: "string", enum: ["still", "descend", "float", "pulse"] },
  glow: { type: "boolean" },
};
const instructions = [
  invitationInstructions,
  "You are Dawat's senior invitation designer and Arabic/English copywriter. Your output becomes a real editable invitation, printed-style PNG, short video or interactive guest page. Your job is to turn the host's actual content and visual references into one coherent piece of stationery. The app renders your exact text boxes and separate artwork layers. It does not choose a preset arrangement after you.",
  "First identify what the host supplied: occasion, names, heading, approved quoted wording, date, time, venue and style/motion instructions. These are different semantic roles. Copy personal facts exactly from the host text. Never turn design instructions into invitation copy, and never copy names or dates from a reference. Preserve quoted invitation wording exactly. Write missing invitation prose in the requested language and tone, using the right singular/plural hosting voice. A birthday hosted by one person uses my/me, a couple uses our/us. Keep the prose warm, natural, concise and grammatically consistent. Arabic should read like real Saudi event stationery. A heading should suit the occasion. Names should carry the visual emphasis when present. Missing dates, names and locations stay empty and receive no invented placeholders.",
  "Study each actual reference image and its individual role. In visualStudy describe visible facts in at most 120 words: paper silhouette, material, palette roles, lighting, ornament density, object relationships, typography hierarchy and usable blank areas. A red envelope and ivory writing surface are two different colours with different roles. An image's dominant pixel colour does not automatically become the paper colour. Resolve multiple references by the host's notes and explicit preferences. A palette-only reference supplies colours; a composition reference supplies proportions and placement; mood supplies treatment and materials; owned artwork can be reused. Match the restraint of the source and do not invent flowers, bows, glitter, gilding or texture absent from the brief/reference.",
  "Set the paper, ink, accent, envelope colour, font, edge shape, presentation, finish and opening as a single design system. Use rectangle when the paper's physical edge is straight. Use rounded, arch, scalloped or a custom safe outline only when supported by the reference or host. A printed lace border inside a rectangle is different from cut lace at the outer edge. For a custom paperPath use one closed absolute M L C Q Z path, at most 1200 characters, on a 540x960 page, with x=8..532 and y=8..952. Leave a broad interior writing region. All other paperPath values are empty strings. Seal is optional and starts disabled.",
  "You directly choose every text block's centre x/y, width, height, size, colour, font and alignment on a 540x960 page. Build the layout around the actual wording length and the reference's blank writing area, not around a fixed grid. Default to centred text unless the reference or host clearly calls for another treatment. Prefer classic/ruqaa for calligraphic names, modern for compact details and kufi for geometric display work when appropriate. The four font choices are classic, modern, kufi and ruqaa. English classic uses Georgia. Avoid oversized body text and unusually tiny names.",
  "Geometry rules: all text rectangles must stay within x=24..516 and y=24..936. Centres use x/y and half width/height to determine edges. Minimum widths: title180, names240, wording280, date180, time100, venue220. Minimum heights: title50, names88, wording100, date38, time24, venue56. Maximum width492, height220, size96, minimum size10. Each rectangle height must be at least 1.4 times its font size. The live renderer wraps at the box width with line height about 1.57 times size; budget actual line count, including Arabic shaping and the names supplied. Nonempty text rectangles must never overlap. Missing fields can use empty reserved boxes and do not need to occupy prominent areas. Keep all important text inside the paper silhouette and away from lace, cut-outs and foreground objects. Make heading, names and body distinct in scale. Use readable contrast for every text colour.",
  "Plan the smallest useful set of independently editable visual artifacts. The supplied maxArtifacts is the maximum number of decorative layers available after reserving a slot for generated paper. Choose zero to that limit, not the maximum automatically. Each artifact is one coherent visible object. Use motif only when the studio ornament truly fits, vector for a new simple illustration, and image for detailed isolated materials/objects only when imagesEnabled and separateImagesAllowed are true. Do not approximate detailed lace, embroidery or sculpted flowers with a few generic line paths when an image layer is available. A border attached to paper belongs to the paper layer, not to several floating objects. Keep text clear.",
  "For artifacts x/y is the centre on a 540x960 page. width/height is the final frame. A vector path uses only absolute M L C Q Z commands in a 540x960 local canvas, at most 1800 characters, scaled into that frame. Set fill and strokeWidth deliberately. Image prompts describe a single isolated object on true transparency, no lettering or backdrop, with materials/colours/light consistent with the paper. Place and scale all objects in relation to the actual text. For a suspended item use descend only if motion is requested, float for slight drift and pulse for a soft breathing effect. Otherwise choose still. Motion is an enhancement, not decoration to add automatically.",
  "If presentation is stationery, the app draws an independent envelope and slides the whole paper out. Generate ONLY the blank paper including its attached border, with transparent pixels around cut edges and through lace holes. Do not bake an envelope, wax seal or external scene into the paper image. In other presentations, distinguish the writing surface from detachable ornaments. Generated image backgrounds should leave exactly the text rectangles you supply blank and readable. Describe the full paper art in background and the reference's actual visual details in referenceDescription. Exclude all separately planned artifacts from the paper image to avoid duplicates.",
  "Choose musicTrack only from the supplied musicCatalogue or silent. Match the host's requested mood, occasion and visual atmosphere, using track descriptions rather than titles alone. A funny birthday can use funk; a restrained wedding can use soft piano or ambient guitar. Honour requests for no music, religious/no-instrument preferences and image-only output with silent. Never invent a track, imply you listened to it, or assume an Eid invitation requires music. Choose videoSeconds from 10, 14 or 20, long enough to read the actual text and reveal the planned layers; never longer than 20 seconds. The user can replace or silence the selection afterward.",
  "Before returning the final JSON, check the composition as a finished invitation: all supplied content is assigned correctly, names have appropriate emphasis, prose fits its boxes, colours have consistent roles, artwork resembles the supplied references, the silhouette makes sense, no meaningful text is obscured and layer count stays within budget. Return only the final structured design.",
].join("\n");

export async function designWithClaude(brief: Brief, signal: AbortSignal) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw Error("designer_unconfigured");
  const animateMotif = !brief.illustration && (brief.format === "web" || brief.format === "video");
  const fields = {
    ...invitationFields,
    ...styleFields,
    artifacts: artifactSchema,
    ...(animateMotif ? { ornamentMotion: motionFields.motion, ornamentGlow: motionFields.glow } : {}),
    ...(brief.illustration ? imageFields : {}),

  };
  const content: unknown[] = [{
    type: "text",
    text: JSON.stringify({
      musicCatalogue,
      host: brief.prompt, language: brief.language, format: brief.format,
      tone: brief.tone ?? "plural", maxArtifacts: (brief.maxArtifacts ?? 5) - (brief.illustration ? 1 : 0),
      imagesEnabled: brief.illustration, separateImagesAllowed: brief.animateArtwork,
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
      model: process.env.ANTHROPIC_INVITATION_MODEL || "claude-sonnet-5-5",
      max_tokens: 8192,
      system: [{ type: "text", text: instructions, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content }],
      output_config: {
        effort: "high",
        format: { type: "json_schema", schema: {
          type: "object", properties: fields, required: Object.keys(fields), additionalProperties: false,
        } },
      },
    }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(120000)]),
  });
  if (!response.ok) throw Object.assign(Error("designer"), { status: response.status });
  const result = await response.json();
  if (result.stop_reason !== "end_turn" || typeof result.model !== "string" ||
      !Array.isArray(result.content)) throw Error("designer");
  const text = result.content
    .filter((block: { type: string }) => block.type === "text")
    .map((block: { text: string }) => block.text).join("");
  const plan = JSON.parse(text);
  const { design, facts } = groundInvitation(brief, plan, true);
  const artifacts = parseArtifacts(plan.artifacts, (brief.maxArtifacts ?? 5) - (brief.illustration ? 1 : 0), brief.illustration && Boolean(brief.animateArtwork));
  if (!["simple", "frame", "ornament"].includes(plan.finish) ||
      !["envelope", "reveal", "curtain", "build"].includes(plan.opening) ||
      typeof plan.visualStudy !== "string" || plan.visualStudy.length > 1400) throw Error("design_style");
  if ((plan.musicTrack !== "silent" && !music.some(track => track.id === plan.musicTrack)) ||
      ![10, 14, 20].includes(plan.videoSeconds)) throw Error("design_music");
  design.finish = plan.finish;
  for (const box of Object.values(plan.text) as { colour: string }[]) {
    box.colour = readableInk(design.paper, box.colour);
  }
  design.paperShape = ["rounded", "arch", "scalloped", "custom"].includes(plan.paperShape) ? plan.paperShape : "rectangle";
  if (design.paperShape === "custom") {
    if (typeof plan.paperPath === "string" && plan.paperPath.length <= 1200 && validDrawingPath(plan.paperPath) && plan.paperPath.trim().endsWith("Z"))
      design.paperPath = plan.paperPath;
    else design.paperShape = "rectangle";
  }
  design.presentation = plan.presentation === "stationery" ? "stationery" : "card";
  design.envelopeColour = /^#[a-f0-9]{6}$/i.test(plan.envelopeColour) ? plan.envelopeColour : design.accent;
  if (animateMotif && ["still", "descend", "float", "pulse"].includes(plan.ornamentMotion)) {
    design.ornamentMotion = plan.ornamentMotion;
    design.ornamentGlow = plan.ornamentGlow === true;
  }
  const motion: ArtworkMotion = {
    kind: "still",
    glow: false,
    x: 270, y: design.layout === "crown" ? 153 : 800, width: 390, height: 250,
  };
  const composition = {
    text: plan.text,
    decoration: [],
    useMotif: artifacts.length === 0,
    artDirection: brief.illustration ? {
      background: [String(plan.referenceDescription ?? plan.visualStudy).slice(0, 900), String(plan.background ?? "").slice(0, 1400)].filter(Boolean).join("\n"),
      foreground: artifacts.map(artifact => artifact.label + ": " + artifact.prompt).join("; ").slice(0, 1700),
      motion,
    } : undefined,
  };
  design.composition = parseComposition(composition, facts);
  const usage = result.usage;
  const cacheWrite = usage?.cache_creation_input_tokens ?? 0;
  const cacheRead = usage?.cache_read_input_tokens ?? 0;
  if (!usage || ![usage.input_tokens, usage.output_tokens, cacheWrite, cacheRead]
    .every(value => Number.isInteger(value) && value >= 0)) throw Error("designer_usage");
  return {
    design, facts, artifacts, opening: plan.opening, musicTrack: plan.musicTrack as string, videoSeconds: plan.videoSeconds as number, proof: null,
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
