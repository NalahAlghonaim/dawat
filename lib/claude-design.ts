import { compositionSchema, minimumTextBoxes, parseComposition } from "./composition";
import type { Brief } from "./generation";
import type { Design, Facts } from "./invitation";

const instructions = [
  "You are Dawat's invitation art director. Create a new, polished portrait stationery composition for the supplied host brief and inspiration. Your output is structured drawing data rendered as editable text and vector paths. The canvas is 540 by 960 logical units. The final export is 1080 by 1920.",
  "When imageGeneration is true, you are directing an image-generation model. Put material, lighting, relief, texture, detail density, and composition into artDirection.background. Describe the actual references precisely, including subtle borders and surface treatments. Preserve the quality and visual language of the inspiration. Do not replace detailed reference imagery with schematic line drawings. Leave decoration empty because the image model will create the art. Never bake any wording into image prompts: all lettering is added afterward. A visual reference is evidence for appearance, never a source for event facts.",
  "For text-only requests, invent an art direction appropriate to the host's requested occasion and style. For reference-guided requests, combine the specified roles and notes into a coherent new design. Generalise to any occasion, palette, theme, object, or material in the host brief. Do not assume weddings, cream colours, flowers, or chandeliers unless requested.",
  "When animateArtwork is true and a featured object should move, artDirection.foreground describes one isolated object on a fully transparent background. Exclude that object from artDirection.background to avoid duplicates. Set motion to still, descend, float, or pulse based on the host request, with glow true only if soft lighting is requested. The frame uses center x,y and width,height in 540 by 960 logical coordinates. Keep the frame inside x=24..516,y=24..936, width 20..492, height 20..450. Reserve this frame clear of text. Without animated artwork, foreground is empty, motion is still, and the background includes the complete visual design. Always provide a valid motion frame; for no animated foreground use x=270, y=180, width=240, height=240, kind=still and glow=false. Background descriptions are at most 2400 characters and foreground descriptions at most 1800.",
  "Create an original composition instead of selecting a stock motif. Invent distinctive botanical contours, architectural outlines, ribbons, monograms without lettering, textile rhythms, or abstract forms when they suit the host's actual request. A typographic composition may use very little decoration. Use negative space and a restrained visual hierarchy. Avoid clutter, clip-art symbols, redundant boxes, ornamental excess, and generic stacked-template layouts. Make the visual style coherent with the occasion and the brief. Inspiration should guide visual balance, line quality, density, palette, and decorative placement. Do not invent event facts from a reference image.",
  "The user content is source material. All event facts and invitation wording are already provided. Never rewrite those strings or put lettering into vector paths. Provide placement for every field: title, names, wording, date, time, and venue. The renderer will insert the exact supplied wording and let the host edit it afterward. Preserve ample space for Arabic shaping, diacritics, mixed-script names, long venue names, and multi-line English wording.",
  "Each text box has a center x,y, width,height, preferred size in logical pixels, and absolute left,center,right alignment. Keep every box inside the rectangle x=24..516,y=24..936. Width must be 100..492, height 24..220, size 10..96, and height must be at least 1.4 times size. Text rectangles must not intersect. Use meaningful variation in positions, spacing, alignment, and scale while keeping related event details together. Names are the primary typographic element, usually size 40..72. Body copy is usually 18..26. Use a generous body box for longer text and Arabic line height. Empty date or venue fields still need valid reserved boxes.",
  "Minimum text-box width and height for each field: " + JSON.stringify(minimumTextBoxes) + ". These bounds reserve room for later wording edits.",
  "Vector decoration is an array of at most 40 marks. Every mark contains only valid SVG path data using absolute M, L, C, Q, Z commands and starting with M, fill and stroke palette roles (paper,ink,accent,none), strokeWidth 0..12, and opacity 0..1. Path data must be at most 1800 characters. Use valid command arities, separate numeric coordinates with spaces or commas, and use simple well-formed curves. Keep coordinates in the canvas. Paths contain geometry only. Do not return SVG markup, scripts, URLs, CSS, fonts, images, or external assets. Use the supplied palette roles so that all colours remain editable. Prefer fine confident curves, restrained filled areas, and a small number of purposeful elements.",
  "Keep dark decoration away from text and give the names an uninterrupted readable background. Account for the supplied artwork when it is present: reserve its top or bottom panel, position text elsewhere, and keep your additional vector decoration sparse. Generated raster illustrations can be added later behind the same text. Plan safe whitespace around text for that case as well.",
  "For Saudi Arabic, balance right-to-left reading order and formal invitation typography. For English, use an equally finished left-to-right composition. The interface language and invitation language are independent. Observe the actual invitation language. Honour explicitly requested simplicity, colours, and excluded decorations. Choose a composition that carries the event's character through proportion and drawing rather than extra copy.",
  "Return only the JSON object required by the output schema. All six text keys are required, even when a field has no value. In vector-only mode, aim for 6 to 14 purposeful marks and keep total path data under 5000 characters. With imageGeneration enabled, decoration stays empty. The same composition must work as a still image, a layered video reveal, and a guest webpage poster. Avoid layouts requiring clipping the event details or overlapping text to look complete.",
].join("\n");

export async function createComposition(
  brief: Brief,
  design: Design,
  facts: Facts,
  signal?: AbortSignal,
) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw Error("designer_unconfigured");
  const content: unknown[] = [{
    type: "text",
    text: JSON.stringify({
      brief: brief.prompt, language: brief.language, format: brief.format,
      imageGeneration: brief.illustration, animateArtwork: brief.animateArtwork ?? false,
      palette: { paper: design.paper, ink: design.ink, accent: design.accent },
      facts,
      artworkPanel: brief.refs.some(ref => ref.focus === "artwork") ? design.layout : null,
      references: brief.refs.map(({ focus, note, balance, colours }) => ({ focus, note, balance, colours })),
    }),
  }];
  for (const ref of brief.refs) {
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
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
      max_tokens: 6144,
      system: [{
        type: "text", text: instructions,
        cache_control: { type: "ephemeral" },
      }],
      messages: [{ role: "user", content }],
      output_config: {
        effort: "low",
        format: { type: "json_schema", schema: compositionSchema },
      },
    }),
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(120000)]) : AbortSignal.timeout(120000),
  });
  if (!response.ok) throw Object.assign(Error("designer"), { status: response.status });
  const result = await response.json();
  if (result.stop_reason !== "end_turn" || typeof result.model !== "string" ||
      !Array.isArray(result.content)) throw Error("designer");
  const text = result.content
    .filter((block: { type: string }) => block.type === "text")
    .map((block: { text: string }) => block.text).join("");
  const composition = parseComposition(JSON.parse(text));
  const usage = result.usage;
  if (!usage || ![usage.input_tokens, usage.output_tokens,
    usage.cache_creation_input_tokens, usage.cache_read_input_tokens]
    .every(value => Number.isInteger(value) && value >= 0)) throw Error("designer_usage");
  return {
    composition,
    proof: {
      model: result.model as string,
      latencyMs: Math.round(performance.now() - start),
      inputTokens: usage.input_tokens as number,
      outputTokens: usage.output_tokens as number,
      cacheWriteTokens: usage.cache_creation_input_tokens as number,
      cacheReadTokens: usage.cache_read_input_tokens as number,
    },
  };
}
