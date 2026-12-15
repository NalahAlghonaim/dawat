import { fontKeys, type FontKey } from "./fonts";
import { mergeLabels, type MergeField } from "./merge";
import { stickerIds } from "./library-index";

// A scene is the whole editable invitation: paper, border, envelope and a stack of layers.
// The studio, the AI designer, templates, previews and every export all read this one model.
// Coordinates are in a 540 × 960 portrait card; x and y are the centre of each layer.

export const SW = 540, SH = 960;

export const enters = ["none", "fade", "rise", "drop", "zoom", "pop", "spin", "slide-start", "slide-end", "unfold", "flip"] as const;
export const loops = ["none", "float", "pulse", "sway", "spin", "twinkle", "bounce", "shimmer", "wiggle"] as const;
export type Enter = (typeof enters)[number];
export type Loop = (typeof loops)[number];
export interface Motion { enter: Enter; loop: Loop; delay: number; duration: number; period: number; glow: boolean }

export const textEffects = ["none", "shadow", "outline", "glow", "neon", "foil", "chrome", "gradient", "emboss", "sticker", "highlight", "extrude", "retro"] as const;
export type TextEffect = (typeof textEffects)[number];
export const textFields = ["title", "names", "wording", "date", "time", "venue"] as const;
export type TextField = (typeof textFields)[number];

export const ornaments = [
  "circle", "rect", "pill", "arch", "heart", "star", "sparkle", "star8", "burst", "blob", "ring", "diamond", "hexagon",
  "triangle", "crescent", "cloud", "line", "wave", "zigzag", "dots", "divider", "swirl", "laurel", "rosette",
  "sunburst", "corner", "banner", "frame-arch", "frame-oval", "frame-double", "frame-scallop", "checker", "stripes",
  "confetti", "halftone", "window", "bubble", "tag", "ticket", "polaroid", "tape", "brush", "lightning", "flourish",
  "lantern", "dome", "palm", "dallah", "geometric",
] as const;
export type OrnamentKey = (typeof ornaments)[number];

export const masks = ["none", "rounded", "circle", "oval", "arch", "heart", "star", "blob", "polaroid", "stamp", "film"] as const;
export type Mask = (typeof masks)[number];
export const filters = ["none", "mono", "sepia", "warm", "cool", "vintage", "fade", "vivid", "noir", "dream", "y2k", "duotone"] as const;
export type PhotoFilter = (typeof filters)[number];

export const textures = ["flat", "linen", "grain", "kraft", "marble", "watercolour", "vellum", "glitter", "holo", "chrome", "checker", "gingham", "grid", "dots", "stripes", "stars", "halftone", "geometric", "waves", "terrazzo", "clouds", "sunrays"] as const;
export type Texture = (typeof textures)[number];
export const borders = ["none", "line", "double", "dotted", "dashed", "deco", "scallop", "lace", "geometric", "film", "corners", "rope", "neon", "checker", "zigzag", "arch", "stitch", "dots"] as const;
export type BorderStyle = (typeof borders)[number];
export const paperShapes = ["rectangle", "rounded", "arch", "scalloped", "ticket", "stamp", "circle"] as const;
export type PaperShape = (typeof paperShapes)[number];
export const gradients = ["none", "linear", "radial", "sunset", "mesh"] as const;
export type Gradient = (typeof gradients)[number];

export const envelopeStyles = ["classic", "pointed", "square", "pocket", "wallet"] as const;
export type EnvelopeStyle = (typeof envelopeStyles)[number];
export const seals = ["none", "wax", "heart", "star", "flower", "monogram"] as const;
export type Seal = (typeof seals)[number];
export const openings = ["envelope", "unfold", "gatefold", "curtain", "reveal", "build"] as const;
export type Opening = (typeof openings)[number];

interface Base {
  id: string;
  x: number; y: number; w: number; h: number;
  rotation: number; opacity: number;
  motion: Motion;
  flip?: boolean;
  locked?: boolean;
  hidden?: boolean;
  shadow?: boolean;
  name?: string;
}
export interface TextLayer extends Base {
  kind: "text";
  text: string;
  field?: TextField;
  font: FontKey;
  size: number;
  colour: string;
  colour2?: string;
  align: "start" | "center" | "end";
  bold: boolean;
  italic?: boolean;
  spacing: number;
  line: number;
  upper?: boolean;
  effect: TextEffect;
  curve: number;
}
export interface StickerLayer extends Base { kind: "sticker"; asset: string; tint?: string }
export interface OrnamentLayer extends Base { kind: "ornament"; shape: OrnamentKey; colour: string; colour2: string; stroke: number; fill: boolean }
export interface PhotoLayer extends Base {
  kind: "photo"; src: string; mask: Mask; filter: PhotoFilter; frame?: string; colour2?: string;
  fit: "cover" | "contain"; zoom: number; panX: number; panY: number;
}
export type Layer = TextLayer | StickerLayer | OrnamentLayer | PhotoLayer;

export interface Background {
  colour: string;
  colour2: string;
  gradient: Gradient;
  angle: number;
  texture: Texture;
  textureColour: string;
  textureStrength: number;
  photo?: string;
  photoOpacity: number;
  photoFit: "cover" | "contain";
  shape: PaperShape;
  border: BorderStyle;
  borderColour: string;
  borderInset: number;
  borderWidth: number;
}
export interface Envelope {
  style: EnvelopeStyle;
  colour: string;
  liner: string;
  linerTexture: Texture;
  seal: Seal;
  sealColour: string;
  monogram: string;
}
export interface Scene {
  v: 1;
  bg: Background;
  layers: Layer[];
  envelope: Envelope;
  opening: Opening;
  desk: string;
  style?: string;
  // Shown in name fields when a card has no guest, such as the shared link.
  guestFallback?: string;
}

const hex = /^#[0-9a-f]{6}$/i;
const pick = <T extends string>(list: readonly T[], value: unknown, fallback: T): T =>
  list.includes(value as T) ? value as T : fallback;
const num = (value: unknown, lo: number, hi: number, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.max(lo, Math.min(hi, value)) : fallback;
const colour = (value: unknown, fallback: string) => typeof value === "string" && hex.test(value) ? value.toLowerCase() : fallback;
const str = (value: unknown, max: number, fallback = "") => typeof value === "string" ? value.slice(0, max) : fallback;

export function newId() {
  return Math.random().toString(36).slice(2, 10);
}
export const stillMotion: Motion = { enter: "none", loop: "none", delay: 0, duration: 1, period: 4, glow: false };
export function motion(enter: Enter = "fade", delay = 0, loop: Loop = "none", duration = 1.2, glow = false): Motion {
  return { enter, loop, delay, duration, period: loop === "spin" ? 12 : loop === "twinkle" ? 2.2 : 4, glow };
}
export function moves(m: Motion) {
  return m.enter !== "none" || m.loop !== "none";
}

export function defaultBackground(colour = "#f8f3e9", ink = "#2f2a26"): Background {
  return {
    colour, colour2: colour, gradient: "none", angle: 160, texture: "grain", textureColour: ink, textureStrength: .35,
    photoOpacity: 1, photoFit: "cover", shape: "rectangle", border: "none", borderColour: ink, borderInset: 24, borderWidth: 2,
  };
}
export function defaultEnvelope(colour = "#b7895c"): Envelope {
  return { style: "classic", colour, liner: "#f3e7d3", linerTexture: "flat", seal: "wax", sealColour: "#8c2f39", monogram: "" };
}

function parseMotion(value: unknown): Motion {
  const m = (value && typeof value === "object" ? value : {}) as Partial<Motion>;
  return {
    enter: pick(enters, m.enter, "none"), loop: pick(loops, m.loop, "none"),
    delay: num(m.delay, 0, 12, 0), duration: num(m.duration, .2, 6, 1.2), period: num(m.period, .6, 20, 4), glow: m.glow === true,
  };
}

export function parseLayer(value: unknown, images: Record<string, string> = {}): Layer | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const base: Base = {
    id: typeof v.id === "string" && /^[a-z0-9]{2,16}$/i.test(v.id) ? v.id : newId(),
    x: num(v.x, -SW, SW * 2, SW / 2), y: num(v.y, -SH, SH * 2, SH / 2),
    w: num(v.w, 6, SW * 3, 120), h: num(v.h, 6, SH * 3, 120),
    rotation: num(v.rotation, -360, 360, 0), opacity: num(v.opacity, 0, 1, 1),
    motion: parseMotion(v.motion),
    ...(v.flip === true ? { flip: true } : {}), ...(v.locked === true ? { locked: true } : {}),
    ...(v.hidden === true ? { hidden: true } : {}), ...(v.shadow === true ? { shadow: true } : {}),
    ...(typeof v.name === "string" && v.name ? { name: v.name.slice(0, 40) } : {}),
  };
  if (v.kind === "text") {
    return {
      ...base, kind: "text", text: str(v.text, 400),
      ...(textFields.includes(v.field as TextField) ? { field: v.field as TextField } : {}),
      font: pick(fontKeys, v.font, "classic"), size: num(v.size, 6, 220, 24),
      colour: colour(v.colour, "#2f2a26"), ...(hex.test(String(v.colour2)) ? { colour2: colour(v.colour2, "#c9a253") } : {}),
      align: pick(["start", "center", "end"] as const, v.align, "center"), bold: v.bold === true,
      ...(v.italic === true ? { italic: true } : {}), spacing: num(v.spacing, -5, 40, 0), line: num(v.line, .8, 2.6, 1.3),
      ...(v.upper === true ? { upper: true } : {}), effect: pick(textEffects, v.effect, "none"), curve: num(v.curve, -100, 100, 0),
    };
  }
  if (v.kind === "sticker") {
    if (typeof v.asset !== "string" || !stickerIds.has(v.asset)) return null;
    return { ...base, kind: "sticker", asset: v.asset, ...(hex.test(String(v.tint)) ? { tint: colour(v.tint, "#000000") } : {}) };
  }
  if (v.kind === "ornament") {
    return {
      ...base, kind: "ornament", shape: pick(ornaments, v.shape, "circle"),
      colour: colour(v.colour, "#c9a253"), colour2: colour(v.colour2, "#ffffff"), stroke: num(v.stroke, 0, 40, 2), fill: v.fill !== false,
    };
  }
  if (v.kind === "photo") {
    const raw = typeof v.src === "string" ? images[v.src] ?? v.src : "";
    if (!/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(raw) && !/^ref:\d{1,2}$/.test(raw)) return null;
    return {
      ...base, kind: "photo", src: raw, mask: pick(masks, v.mask, "none"), filter: pick(filters, v.filter, "none"),
      ...(hex.test(String(v.frame)) ? { frame: colour(v.frame, "#ffffff") } : {}),
      ...(hex.test(String(v.colour2)) ? { colour2: colour(v.colour2, "#ff4fa3") } : {}),
      fit: v.fit === "contain" ? "contain" : "cover", zoom: num(v.zoom, 1, 4, 1), panX: num(v.panX, -1, 1, 0), panY: num(v.panY, -1, 1, 0),
    };
  }
  return null;
}

export function parseScene(value: unknown, images: Record<string, string> = {}): Scene | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Partial<Scene> & Record<string, unknown>;
  const b = (v.bg && typeof v.bg === "object" ? v.bg : {}) as Partial<Background>;
  const base = defaultBackground();
  const photo = typeof b.photo === "string" ? images[b.photo] ?? b.photo : undefined;
  const bg: Background = {
    colour: colour(b.colour, base.colour), colour2: colour(b.colour2, colour(b.colour, base.colour)),
    gradient: pick(gradients, b.gradient, "none"), angle: num(b.angle, 0, 360, 160),
    texture: pick(textures, b.texture, "flat"), textureColour: colour(b.textureColour, "#000000"), textureStrength: num(b.textureStrength, 0, 1, .35),
    ...(photo && (/^data:image\//.test(photo) || /^ref:\d{1,2}$/.test(photo)) ? { photo } : {}),
    photoOpacity: num(b.photoOpacity, 0, 1, 1), photoFit: b.photoFit === "contain" ? "contain" : "cover",
    shape: pick(paperShapes, b.shape, "rectangle"), border: pick(borders, b.border, "none"),
    borderColour: colour(b.borderColour, "#2f2a26"), borderInset: num(b.borderInset, 0, 120, 24), borderWidth: num(b.borderWidth, .5, 16, 2),
  };
  const e = (v.envelope && typeof v.envelope === "object" ? v.envelope : {}) as Partial<Envelope>;
  const envelope: Envelope = {
    style: pick(envelopeStyles, e.style, "classic"), colour: colour(e.colour, "#b7895c"), liner: colour(e.liner, "#f3e7d3"),
    linerTexture: pick(textures, e.linerTexture, "flat"), seal: pick(seals, e.seal, "wax"), sealColour: colour(e.sealColour, "#8c2f39"),
    monogram: str(e.monogram, 3),
  };
  const layers = (Array.isArray(v.layers) ? v.layers : []).slice(0, 80).map(layer => parseLayer(layer, images)).filter((l): l is Layer => !!l);
  const ids = new Set<string>();
  for (const layer of layers) {
    if (ids.has(layer.id)) layer.id = newId();
    ids.add(layer.id);
  }
  return {
    v: 1, bg, layers, envelope, opening: pick(openings, v.opening, "envelope"),
    desk: colour(v.desk, "#efe7dc"), ...(typeof v.style === "string" ? { style: v.style.slice(0, 60) } : {}),
    ...(typeof v.guestFallback === "string" && v.guestFallback.trim() ? { guestFallback: v.guestFallback.trim().slice(0, 40) } : {}),
  };
}

export function layerLabel(layer: Layer, ar: boolean) {
  if (layer.name) return layer.name;
  const t = (a: string, e: string) => ar ? a : e;
  if (layer.kind === "text") {
    const field: Record<TextField, [string, string]> = {
      title: ["العنوان", "Heading"], names: ["الأسماء", "Names"], wording: ["نص الدعوة", "Wording"],
      date: ["التاريخ", "Date"], time: ["الوقت", "Time"], venue: ["المكان", "Venue"],
    };
    const readable = layer.text.replace(/\{(first_name|last_name|name)\}/g, (_, key: MergeField) => "‹" + mergeLabels[key][ar ? 0 : 1] + "›");
    return layer.field ? t(field[layer.field][0], field[layer.field][1]) : (readable.trim().slice(0, 28) || t("نص", "Text"));
  }
  if (layer.kind === "sticker") return layer.asset.replace(/^[ci]-/, "").replace(/-(line|solid|duo)$/, "").replaceAll("-", " ");
  if (layer.kind === "photo") return t("صورة", "Photo");
  return layer.shape.replaceAll("-", " ");
}

// Swaps every colour in a scene through a palette map, so one tap can recolour a whole design.
export function recolour(scene: Scene, from: string[], to: string[]): Scene {
  const map = new Map(from.map((c, i) => [c.toLowerCase(), to[i % to.length]]));
  const swap = (c: string) => map.get(c.toLowerCase()) ?? c;
  const bg = { ...scene.bg, colour: swap(scene.bg.colour), colour2: swap(scene.bg.colour2), borderColour: swap(scene.bg.borderColour), textureColour: swap(scene.bg.textureColour) };
  const layers = scene.layers.map(layer => {
    if (layer.kind === "text") return { ...layer, colour: swap(layer.colour), ...(layer.colour2 ? { colour2: swap(layer.colour2) } : {}) };
    if (layer.kind === "ornament") return { ...layer, colour: swap(layer.colour), colour2: swap(layer.colour2) };
    if (layer.kind === "sticker" && layer.tint) return { ...layer, tint: swap(layer.tint) };
    return layer;
  });
  return { ...scene, bg, layers, envelope: { ...scene.envelope, colour: swap(scene.envelope.colour), liner: swap(scene.envelope.liner) } };
}
export function sceneColours(scene: Scene) {
  const all = [scene.bg.colour, scene.bg.colour2, scene.bg.borderColour, ...scene.layers.flatMap(layer =>
    layer.kind === "text" ? [layer.colour, layer.colour2 ?? ""] : layer.kind === "ornament" ? [layer.colour, layer.colour2] : layer.kind === "sticker" ? [layer.tint ?? ""] : [])];
  return Array.from(new Set(all.filter(c => hex.test(c)).map(c => c.toLowerCase()))).slice(0, 6);
}
export const palettes: { key: string; ar: string; en: string; colours: string[] }[] = [
  { key: "ivory", ar: "عاجي وذهبي", en: "Ivory & gold", colours: ["#f8f3e9", "#2f2a26", "#b8954f", "#e9dcc4"] },
  { key: "najd", ar: "نجدي", en: "Najd", colours: ["#f3e6d3", "#5a2e1d", "#b5542f", "#2f5d50"] },
  { key: "night", ar: "ليل وذهب", en: "Night & gold", colours: ["#14213d", "#f6ecd2", "#d4af37", "#2b3a67"] },
  { key: "sage", ar: "زيتي", en: "Sage", colours: ["#eef0e6", "#2e3b2c", "#8a9a5b", "#c9d1b5"] },
  { key: "blush", ar: "وردي ناعم", en: "Blush", colours: ["#fbeff0", "#4a2c34", "#d98f9b", "#f3d3d8"] },
  { key: "y2k", ar: "ألفينات", en: "Y2K", colours: ["#f9e8ff", "#2a1b5c", "#ff4fb8", "#7fd6ff"] },
  { key: "chrome", ar: "كروم", en: "Chrome", colours: ["#0d0d12", "#e8ecf3", "#9aa4b5", "#ff2fd0"] },
  { key: "retro", ar: "سبعينات", en: "70s", colours: ["#fbe9cf", "#4a2511", "#e3762d", "#f2b33d"] },
  { key: "mono", ar: "أبيض وأسود", en: "Black & white", colours: ["#ffffff", "#111111", "#111111", "#e6e6e6"] },
  { key: "ocean", ar: "بحري", en: "Ocean", colours: ["#eaf4f6", "#0e3a4a", "#2a8fa8", "#bfe1e8"] },
  { key: "berry", ar: "عنابي", en: "Berry", colours: ["#2a0f1d", "#f7e3e9", "#c2185b", "#5c1a33"] },
  { key: "candy", ar: "حلاوة", en: "Candy", colours: ["#fff4c7", "#3b1f6b", "#ff6f91", "#7be0c3"] },
];
