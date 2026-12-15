import type { FontKey } from "./fonts";
import type { Invitation } from "./invitation";
import {
  defaultBackground, defaultEnvelope, motion, newId, stillMotion,
  type Background, type Envelope, type Layer, type Motion, type OrnamentKey, type OrnamentLayer, type Scene, type StickerLayer, type TextField, type TextLayer,
} from "./scene";

type TextOptions = Partial<Omit<TextLayer, "kind" | "id">>;
export function text(content: TextField | string, x: number, y: number, w: number, h: number, font: FontKey, size: number, colour: string, options: TextOptions = {}): TextLayer {
  const fields: string[] = ["title", "names", "wording", "date", "time", "venue"];
  const field = fields.includes(content) ? content as TextField : undefined;
  return {
    id: newId(), kind: "text", x, y, w, h, rotation: 0, opacity: 1, motion: stillMotion,
    text: field ? "" : content, ...(field ? { field } : {}), font, size, colour, align: "center", bold: false, spacing: 0,
    line: 1.3, effect: "none", curve: 0, ...options,
  };
}
export function sticker(asset: string, x: number, y: number, size: number, options: Partial<Omit<StickerLayer, "kind" | "id" | "asset">> = {}): StickerLayer {
  return { id: newId(), kind: "sticker", asset, x, y, w: size, h: size, rotation: 0, opacity: 1, motion: stillMotion, ...options };
}
export function ornament(shape: OrnamentKey, x: number, y: number, w: number, h: number, colour: string, colour2 = "#ffffff", options: Partial<Omit<OrnamentLayer, "kind" | "id" | "shape">> = {}): OrnamentLayer {
  return { id: newId(), kind: "ornament", shape, x, y, w, h, rotation: 0, opacity: 1, motion: stillMotion, colour, colour2, stroke: 0, fill: true, ...options };
}
const m = motion;
const bg = (colour: string, ink: string, patch: Partial<Background> = {}): Background => ({ ...defaultBackground(colour, ink), ...patch });
const env = (colour: string, patch: Partial<Envelope> = {}): Envelope => ({ ...defaultEnvelope(colour), ...patch });

// Standard text stack, so every template carries all the event details as editable, bound layers.
function details(ink: string, font: FontKey, top = 640, options: TextOptions = {}, start = 1.4): Layer[] {
  return [
    text("wording", 270, top, 400, 96, font, 17, ink, { line: 1.45, motion: m("fade", start), ...options }),
    text("date", 270, top + 92, 400, 34, font, 19, ink, { bold: true, motion: m("rise", start + .4), ...options }),
    text("time", 270, top + 126, 400, 28, font, 16, ink, { motion: m("fade", start + .6), ...options }),
    text("venue", 270, top + 166, 420, 46, font, 16, ink, { motion: m("fade", start + .8), ...options }),
  ];
}

export type SceneTemplate = { key: string; ar: string; en: string; tags: string; build: () => Scene };
export const sceneTemplates: SceneTemplate[] = [
  { key: "minimal", ar: "بسيط وأنيق", en: "Simple & clean", tags: "basic minimal wedding formal", build: () => ({
    v: 1, desk: "#ece8e1", opening: "envelope",
    bg: bg("#fbf9f4", "#222222", { texture: "grain", textureStrength: .25, border: "line", borderColour: "#222222", borderWidth: 1, borderInset: 26 }),
    envelope: env("#e9e3d8", { seal: "monogram", sealColour: "#222222" }),
    layers: [
      text("title", 270, 230, 420, 40, "cairo", 15, "#222222", { spacing: 4, upper: true, motion: m("fade", .2) }),
      text("names", 270, 360, 440, 170, "serif", 54, "#111111", { line: 1.15, motion: m("rise", .5, "none", 1.4) }),
      ornament("line", 270, 480, 90, 6, "#222222", "#ffffff", { stroke: 1, motion: m("unfold", 1) }),
      ...details("#333333", "cairo", 590),
    ],
  }) },
  { key: "najd", ar: "نجدي", en: "Najdi", tags: "najd saudi heritage traditional gathering", build: () => ({
    v: 1, desk: "#e7d8c2", opening: "envelope",
    bg: bg("#f1e2c8", "#5a2e1d", { texture: "kraft", textureStrength: .35, border: "geometric", borderColour: "#8a3d22", borderInset: 22, borderWidth: 2 }),
    envelope: env("#8a3d22", { liner: "#2f5d50", seal: "star", sealColour: "#c69c4d" }),
    layers: [
      ornament("geometric", 270, 140, 300, 70, "#2f5d50", "#ffffff", { opacity: .7, stroke: 1.2, motion: m("fade", .1) }),
      ornament("palm", 96, 820, 120, 190, "#2f5d50", "#3f7a68", { motion: m("rise", .9) }),
      ornament("dallah", 450, 836, 96, 150, "#b5542f", "#8a3d22", { motion: m("rise", 1.1, "sway") }),
      text("title", 270, 250, 420, 46, "rakkas", 26, "#8a3d22", { motion: m("fade", .2) }),
      text("names", 270, 365, 440, 150, "ruqaa", 56, "#5a2e1d", { motion: m("rise", .5, "none", 1.4) }),
      ornament("divider", 270, 462, 200, 16, "#b5542f", "#b5542f", { stroke: 1.4, motion: m("unfold", 1) }),
      ...details("#5a2e1d", "classic", 545),
    ],
  }) },
  { key: "gala", ar: "ذهبي فخم", en: "Gold gala", tags: "glam luxury gold black formal wedding gala", build: () => ({
    v: 1, desk: "#1b1b1f", opening: "envelope",
    bg: bg("#0f0f12", "#d4af37", { gradient: "radial", colour2: "#050507", texture: "glitter", textureColour: "#d4af37", textureStrength: .18, border: "deco", borderColour: "#d4af37", borderWidth: 1.4, borderInset: 24 }),
    envelope: env("#111114", { liner: "#d4af37", linerTexture: "glitter", seal: "wax", sealColour: "#b8913f" }),
    layers: [
      ornament("sunburst", 270, 360, 520, 520, "#d4af37", "#ffffff", { opacity: .08, motion: m("fade", 0, "spin", 3) }),
      ornament("sparkle", 120, 170, 28, 40, "#f3d98b", "#ffffff", { motion: m("pop", .8, "twinkle") }),
      ornament("sparkle", 430, 250, 20, 30, "#f3d98b", "#ffffff", { motion: m("pop", 1.1, "twinkle") }),
      ornament("sparkle", 410, 820, 24, 34, "#f3d98b", "#ffffff", { motion: m("pop", 1.4, "twinkle") }),
      text("title", 270, 225, 420, 40, "deco", 18, "#d4af37", { spacing: 3, motion: m("fade", .2) }),
      text("names", 270, 360, 450, 170, "deco", 48, "#d4af37", { effect: "foil", line: 1.15, motion: m("zoom", .5, "shimmer", 1.6) }),
      ornament("divider", 270, 470, 220, 16, "#d4af37", "#d4af37", { stroke: 1.2, motion: m("unfold", 1.2) }),
      ...details("#efe3c2", "serif", 580),
    ],
  }) },
  { key: "y2k", ar: "ألفينات", en: "Y2K", tags: "y2k 2000s collage birthday retro computer pink chrome butterfly", build: () => ({
    v: 1, desk: "#f3e6ff", opening: "reveal",
    bg: bg("#f7e8ff", "#7b5cff", { gradient: "mesh", colour2: "#b8e8ff", texture: "holo", textureStrength: .45 }),
    envelope: env("#ff8fd1", { liner: "#7fd6ff", seal: "heart", sealColour: "#ff4fb8" }),
    layers: [
      ornament("checker", 270, 40, 540, 40, "#2a1b5c", "#ffffff", { motion: m("slide-start", 0) }),
      sticker("c-butterfly", 92, 150, 110, { rotation: -14, motion: m("pop", .6, "float") }),
      sticker("c-cherries", 455, 170, 84, { rotation: 12, motion: m("pop", .8, "sway") }),
      ornament("window", 270, 470, 430, 380, "#ff4fb8", "#ffffff", { stroke: 3, shadow: true, motion: m("pop", .3) }),
      text("Windows 2000 :) .exe", 220, 297, 300, 24, "pixel", 20, "#ffffff", { align: "start", motion: m("fade", .7) }),
      text("title", 270, 370, 380, 40, "pixel", 26, "#2a1b5c", { motion: m("fade", .8) }),
      text("names", 270, 455, 390, 110, "rounded", 46, "#ff4fb8", { effect: "retro", colour2: "#2a1b5c", line: 1.05, motion: m("pop", 1, "pulse") }),
      text("wording", 270, 560, 360, 70, "pixel", 20, "#2a1b5c", { motion: m("fade", 1.4) }),
      ornament("sparkle", 470, 380, 34, 50, "#ffffff", "#ffffff", { motion: m("pop", 1.2, "twinkle", 1, true) }),
      ornament("sparkle", 66, 600, 26, 40, "#ff4fb8", "#ffffff", { motion: m("pop", 1.3, "twinkle") }),
      sticker("c-mobile-phone", 80, 810, 92, { rotation: -18, motion: m("drop", 1.6, "float") }),
      sticker("c-optical-disk", 455, 800, 104, { motion: m("spin", 1.8, "spin") }),
      text("date", 270, 740, 360, 34, "rounded", 22, "#2a1b5c", { effect: "sticker", colour2: "#ffffff", motion: m("rise", 1.9) }),
      text("time", 270, 778, 300, 28, "pixel", 20, "#2a1b5c", { motion: m("fade", 2) }),
      text("venue", 270, 840, 280, 50, "pixel", 20, "#2a1b5c", { motion: m("fade", 2.2) }),
    ],
  }) },
  { key: "garden", ar: "حديقة ورد", en: "Rose garden", tags: "floral flowers wedding engagement spring romantic", build: () => ({
    v: 1, desk: "#e9eee4", opening: "envelope",
    bg: bg("#f6f4ee", "#8a9a5b", { texture: "watercolour", textureColour: "#a9bf8a", textureStrength: .7, shape: "arch", border: "arch", borderColour: "#8a9a5b", borderWidth: 1.2, borderInset: 18 }),
    envelope: env("#c9d1b5", { liner: "#f3d3d8", seal: "flower", sealColour: "#d98f9b" }),
    layers: [
      sticker("c-rose", 120, 150, 96, { rotation: -20, motion: m("pop", .5, "sway") }),
      sticker("c-tulip", 430, 160, 80, { rotation: 18, motion: m("pop", .7, "sway") }),
      sticker("c-cherry-blossom", 70, 860, 90, { motion: m("rise", 1.5, "float") }),
      sticker("c-bouquet", 460, 850, 110, { rotation: 8, motion: m("rise", 1.7) }),
      ornament("laurel", 270, 380, 330, 300, "#8a9a5b", "#a9bf8a", { stroke: 1.4, opacity: .8, motion: m("fade", .3) }),
      text("title", 270, 235, 380, 40, "serif", 17, "#5b6b3a", { motion: m("fade", .2) }),
      text("names", 270, 380, 300, 150, "script", 56, "#3f4a2a", { line: 1.1, motion: m("rise", .6, "none", 1.5) }),
      ...details("#3f4a2a", "serif", 590),
    ],
  }) },
  { key: "ramadan", ar: "ليالي رمضان والعيد", en: "Ramadan & Eid nights", tags: "ramadan eid gathering iftar suhoor islamic lantern moon night", build: () => ({
    v: 1, desk: "#0e1a33", opening: "curtain",
    bg: bg("#14213d", "#d4af37", { gradient: "linear", colour2: "#0b1428", texture: "stars", textureColour: "#f3d98b", textureStrength: .5, border: "geometric", borderColour: "#d4af37", borderInset: 20, borderWidth: 1.4 }),
    envelope: env("#14213d", { liner: "#d4af37", linerTexture: "geometric", seal: "star", sealColour: "#d4af37" }),
    layers: [
      ornament("crescent", 400, 150, 110, 110, "#f3d98b", "#ffffff", { rotation: -25, motion: m("fade", .3, "pulse", 1.5, true) }),
      ornament("lantern", 110, 175, 76, 150, "#d4af37", "#fff1b8", { motion: m("drop", .5, "sway") }),
      ornament("lantern", 180, 150, 54, 108, "#d4af37", "#fff1b8", { motion: m("drop", .8, "sway") }),
      ornament("dome", 270, 905, 540, 150, "#0b1428", "#d4af37", { motion: m("rise", .4) }),
      text("title", 270, 320, 420, 46, "rakkas", 26, "#d4af37", { motion: m("fade", .4) }),
      text("names", 270, 430, 440, 140, "ruqaa", 50, "#f6ecd2", { motion: m("rise", .7, "none", 1.4) }),
      ...details("#f6ecd2", "classic", 560),
    ],
  }) },
  { key: "seventies", ar: "سبعينات", en: "70s groovy", tags: "70s retro groovy disco sunset birthday", build: () => ({
    v: 1, desk: "#f6dfbd", opening: "reveal",
    bg: bg("#fbe9cf", "#e3762d", { texture: "sunrays", textureColour: "#f2b33d", textureStrength: .6, shape: "rounded" }),
    envelope: env("#e3762d", { liner: "#f2b33d", seal: "flower", sealColour: "#4a2511" }),
    layers: [
      ornament("wave", 270, 120, 540, 60, "#e3762d", "#ffffff", { stroke: 10, motion: m("slide-start", .1) }),
      ornament("wave", 270, 150, 540, 60, "#f2b33d", "#ffffff", { stroke: 10, motion: m("slide-end", .2) }),
      sticker("c-sunflower", 450, 840, 130, { motion: m("spin", 1.4, "sway") }),
      sticker("c-mirror-ball", 90, 830, 100, { motion: m("drop", 1.6, "spin") }),
      text("title", 270, 270, 420, 50, "groovy", 28, "#4a2511", { curve: 30, motion: m("fade", .3) }),
      text("names", 270, 400, 460, 160, "groovy", 60, "#e3762d", { effect: "retro", colour2: "#4a2511", line: 1.05, motion: m("pop", .6, "wiggle") }),
      ...details("#4a2511", "cairo", 560),
    ],
  }) },
  { key: "neon", ar: "نيون", en: "Neon night", tags: "neon party night disco 80s club birthday", build: () => ({
    v: 1, desk: "#0a0a12", opening: "reveal",
    bg: bg("#0b0b16", "#ff2fd0", { gradient: "radial", colour2: "#020205", texture: "grid", textureColour: "#7f2fff", textureStrength: .5, border: "neon", borderColour: "#ff2fd0", borderWidth: 2, borderInset: 22 }),
    envelope: env("#16162a", { liner: "#ff2fd0", seal: "star", sealColour: "#2fe6ff" }),
    layers: [
      sticker("c-mirror-ball", 270, 150, 120, { motion: m("drop", .2, "spin") }),
      ornament("confetti", 270, 480, 500, 880, "#ff2fd0", "#2fe6ff", { opacity: .55, motion: m("fade", .6, "twinkle") }),
      text("title", 270, 290, 440, 50, "neon", 26, "#2fe6ff", { effect: "neon", motion: m("fade", .4, "twinkle") }),
      text("names", 270, 410, 470, 150, "neon", 54, "#ff2fd0", { effect: "neon", line: 1.1, motion: m("zoom", .8, "pulse") }),
      ...details("#ffffff", "cairo", 580, {}),
    ],
  }) },
  { key: "kids", ar: "عيد ميلاد طفل", en: "Kids party", tags: "kids children birthday colourful balloons cake fun", build: () => ({
    v: 1, desk: "#fff2c2", opening: "reveal",
    bg: bg("#fff7d6", "#ff6f91", { texture: "dots", textureColour: "#7be0c3", textureStrength: .5, shape: "scalloped" }),
    envelope: env("#7be0c3", { liner: "#ff6f91", seal: "heart", sealColour: "#ff6f91" }),
    layers: [
      sticker("c-balloon", 90, 170, 120, { rotation: -10, motion: m("rise", .3, "float") }),
      sticker("c-balloon", 450, 140, 100, { rotation: 12, tint: "#7be0c3", motion: m("rise", .5, "float") }),
      sticker("c-birthday-cake", 270, 830, 150, { motion: m("pop", 1.6, "bounce") }),
      sticker("c-party-popper", 455, 820, 90, { motion: m("pop", 1.9, "wiggle") }),
      text("title", 270, 270, 420, 46, "playful", 26, "#3b1f6b", { motion: m("fade", .2) }),
      text("names", 270, 380, 450, 140, "rounded", 58, "#ff6f91", { effect: "sticker", colour2: "#ffffff", motion: m("pop", .6, "pulse") }),
      ...details("#3b1f6b", "rounded", 530),
    ],
  }) },
  { key: "racing", ar: "سيارات وسباق", en: "Race day", tags: "cars racing boys birthday speed motors", build: () => ({
    v: 1, desk: "#e5e5e5", opening: "reveal",
    bg: bg("#f4f4f2", "#111111", { texture: "halftone", textureColour: "#111111", textureStrength: .35, border: "checker", borderColour: "#111111", borderInset: 18 }),
    envelope: env("#d62828", { liner: "#111111", seal: "star", sealColour: "#f7c600" }),
    layers: [
      ornament("lightning", 440, 190, 80, 130, "#f7c600", "#111111", { stroke: 2, rotation: 12, motion: m("pop", .4, "wiggle") }),
      sticker("c-chequered-flag", 100, 190, 100, { rotation: -12, motion: m("flip", .5, "sway") }),
      text("title", 270, 300, 420, 46, "display", 30, "#d62828", { upper: true, motion: m("slide-start", .3) }),
      text("names", 270, 410, 460, 140, "display", 64, "#111111", { effect: "extrude", colour2: "#f7c600", upper: true, line: 1, motion: m("slide-end", .6) }),
      sticker("c-racing-car", 270, 820, 210, { motion: m("slide-start", 1.4, "bounce", .9) }),
      ...details("#111111", "cairo", 540, {}, 1.2),
    ],
  }) },
  { key: "graduation", ar: "تخرّج", en: "Graduation", tags: "graduation university school achievement navy gold", build: () => ({
    v: 1, desk: "#dfe3ea", opening: "envelope",
    bg: bg("#102a43", "#d4af37", { texture: "linen", textureColour: "#ffffff", textureStrength: .25, border: "double", borderColour: "#d4af37", borderInset: 24, borderWidth: 1.6 }),
    envelope: env("#102a43", { liner: "#d4af37", seal: "wax", sealColour: "#b8913f" }),
    layers: [
      sticker("c-graduation-cap", 270, 170, 130, { motion: m("drop", .3, "float") }),
      ornament("laurel", 270, 420, 360, 330, "#d4af37", "#d4af37", { stroke: 1.4, opacity: .85, motion: m("fade", .5) }),
      text("title", 270, 300, 420, 40, "cairo", 18, "#d4af37", { spacing: 3, upper: true, motion: m("fade", .4) }),
      text("names", 270, 420, 300, 140, "serif", 46, "#ffffff", { motion: m("rise", .8) }),
      ...details("#e9eef5", "cairo", 640),
    ],
  }) },
  { key: "baby", ar: "استقبال مولود", en: "Baby welcome", tags: "baby shower newborn welcome soft clouds", build: () => ({
    v: 1, desk: "#e8f2f7", opening: "envelope",
    bg: bg("#eaf4f8", "#7aa6c2", { gradient: "linear", colour2: "#fdf1f4", texture: "clouds", textureStrength: .8, shape: "rounded" }),
    envelope: env("#bfe1e8", { liner: "#fdf1f4", seal: "heart", sealColour: "#e8a0b4" }),
    layers: [
      ornament("cloud", 140, 170, 160, 80, "#ffffff", "#ffffff", { motion: m("slide-start", .3, "float") }),
      ornament("crescent", 420, 160, 70, 70, "#f6d77a", "#ffffff", { rotation: -30, motion: m("fade", .6, "twinkle") }),
      sticker("c-teddy-bear", 270, 830, 140, { motion: m("pop", 1.6, "sway") }),
      text("title", 270, 300, 420, 46, "rounded", 22, "#4d7a96", { motion: m("fade", .3) }),
      text("names", 270, 400, 440, 130, "rounded", 52, "#e8889f", { motion: m("rise", .6, "pulse") }),
      ...details("#4d7a96", "rounded", 530),
    ],
  }) },
  { key: "scrapbook", ar: "سكرابوك تسعينات", en: "90s scrapbook", tags: "90s scrapbook collage zine casual birthday friends", build: () => ({
    v: 1, desk: "#d9cbb4", opening: "reveal",
    bg: bg("#f1e7d6", "#3b3b3b", { texture: "grid", textureColour: "#7aa6c2", textureStrength: .45 }),
    envelope: env("#c9a87c", { seal: "star", sealColour: "#ff6f91" }),
    layers: [
      ornament("polaroid", 270, 330, 300, 340, "#ffffff", "#dcd3c4", { rotation: -4, shadow: true, motion: m("drop", .3) }),
      ornament("tape", 270, 165, 130, 34, "#ff9fc4", "#ffffff", { rotation: 3, motion: m("fade", .8) }),
      text("names", 270, 320, 240, 200, "marker", 44, "#2b2b2b", { rotation: -4, motion: m("fade", .7) }),
      text("title", 270, 465, 260, 40, "marker", 22, "#2b2b2b", { rotation: -4, effect: "highlight", colour2: "#ffe45c", motion: m("fade", 1) }),
      sticker("c-smiling-face-with-sunglasses", 430, 190, 80, { rotation: 14, motion: m("pop", 1.2, "wiggle") }),
      sticker("c-star", 92, 520, 58, { motion: m("pop", 1.4, "twinkle") }),
      ...details("#2b2b2b", "marker", 610, {}, 1.5),
    ],
  }) },
  { key: "arch", ar: "قوس عصري", en: "Modern arch", tags: "modern minimal arch terracotta boho wedding engagement", build: () => ({
    v: 1, desk: "#efe3d6", opening: "envelope",
    bg: bg("#c9714d", "#fbf1e6", { texture: "grain", textureColour: "#000000", textureStrength: .3, shape: "arch" }),
    envelope: env("#f3e3d1", { liner: "#c9714d", seal: "monogram", sealColour: "#7a3b22" }),
    layers: [
      ornament("frame-arch", 270, 500, 420, 780, "#fbf1e6", "#fbf1e6", { stroke: 1.2, motion: m("fade", .2) }),
      ornament("circle", 270, 230, 70, 70, "#f4c9a8", "#ffffff", { motion: m("rise", .4, "pulse") }),
      text("title", 270, 330, 360, 40, "cairo", 16, "#fbf1e6", { spacing: 3, upper: true, motion: m("fade", .5) }),
      text("names", 270, 440, 360, 160, "serif", 50, "#fff8f0", { motion: m("rise", .8) }),
      ...details("#fbf1e6", "cairo", 580),
    ],
  }) },
  { key: "chrome", ar: "كروم", en: "Chrome", tags: "chrome silver futuristic y2k night metallic", build: () => ({
    v: 1, desk: "#09090d", opening: "reveal",
    bg: bg("#0d0d12", "#9aa4b5", { gradient: "radial", colour2: "#1c1c26", texture: "glitter", textureColour: "#c3cad6", textureStrength: .2 }),
    envelope: env("#9aa4b5", { liner: "#ff2fd0", seal: "star", sealColour: "#e8ecf3" }),
    layers: [
      ornament("star8", 270, 200, 130, 130, "#c3cad6", "#ffffff", { motion: m("spin", .2, "spin") }),
      ornament("sparkle", 90, 360, 40, 64, "#e8ecf3", "#ffffff", { motion: m("pop", .9, "twinkle", 1, true) }),
      ornament("sparkle", 455, 560, 30, 50, "#e8ecf3", "#ffffff", { motion: m("pop", 1.1, "twinkle", 1, true) }),
      text("title", 270, 320, 420, 44, "cairo", 18, "#e8ecf3", { spacing: 4, upper: true, motion: m("fade", .4) }),
      text("names", 270, 430, 470, 150, "display", 62, "#e8ecf3", { effect: "chrome", line: 1, motion: m("zoom", .7, "shimmer") }),
      ...details("#e8ecf3", "cairo", 590),
    ],
  }) },
  { key: "blush", ar: "خطوبة وردية", en: "Blush engagement", tags: "engagement love wedding pink romantic soft hearts rings", build: () => ({
    v: 1, desk: "#f6e4e6", opening: "envelope",
    bg: bg("#fbeff0", "#d98f9b", { texture: "linen", textureColour: "#d98f9b", textureStrength: .3, border: "lace", borderColour: "#d98f9b", borderWidth: 1, borderInset: 20 }),
    envelope: env("#f3d3d8", { liner: "#ffffff", seal: "heart", sealColour: "#c45b6f" }),
    layers: [
      ornament("frame-oval", 270, 400, 380, 460, "#d98f9b", "#d98f9b", { stroke: 1.4, motion: m("fade", .2) }),
      sticker("c-ring", 270, 225, 74, { motion: m("drop", .4, "pulse") }),
      sticker("c-two-hearts", 410, 600, 60, { motion: m("pop", 1.4, "float") }),
      text("title", 270, 310, 320, 40, "serif", 17, "#8c4a5a", { motion: m("fade", .4) }),
      text("names", 270, 410, 320, 150, "script", 52, "#4a2c34", { motion: m("rise", .7, "none", 1.5) }),
      ...details("#4a2c34", "serif", 690),
    ],
  }) },
  { key: "marble", ar: "رخام", en: "Marble luxe", tags: "marble luxury white gold elegant wedding dinner", build: () => ({
    v: 1, desk: "#e9e7e3", opening: "envelope",
    bg: bg("#f7f6f3", "#9b9b9b", { texture: "marble", textureColour: "#8f8f8f", textureStrength: .5, border: "double", borderColour: "#b8954f", borderInset: 22, borderWidth: 1.4 }),
    envelope: env("#ffffff", { liner: "#b8954f", linerTexture: "marble", seal: "wax", sealColour: "#b8954f" }),
    layers: [
      ornament("rosette", 270, 180, 90, 90, "#b8954f", "#f3e7c4", { motion: m("spin", .2) }),
      text("title", 270, 290, 420, 40, "deco", 17, "#8a6d33", { motion: m("fade", .4) }),
      text("names", 270, 400, 460, 150, "serif", 52, "#2d2a26", { effect: "foil", colour: "#b8954f", motion: m("rise", .7, "shimmer") }),
      ornament("flourish", 270, 500, 240, 40, "#b8954f", "#b8954f", { stroke: 1.2, motion: m("unfold", 1.1) }),
      ...details("#2d2a26", "serif", 610),
    ],
  }) },
  { key: "pool", ar: "صيفي", en: "Summer splash", tags: "summer pool beach tropical holiday", build: () => ({
    v: 1, desk: "#dff4f6", opening: "reveal",
    bg: bg("#c9f0f5", "#0e7c8a", { gradient: "sunset", colour2: "#fff1c1", texture: "waves", textureColour: "#ffffff", textureStrength: .6, shape: "ticket" }),
    envelope: env("#2a8fa8", { liner: "#ffd36e", seal: "star", sealColour: "#ff8a5b" }),
    layers: [
      sticker("c-sun", 430, 140, 120, { motion: m("spin", .2, "spin") }),
      sticker("c-palm-tree", 90, 830, 150, { motion: m("rise", 1.3, "sway") }),
      sticker("c-tropical-drink", 455, 840, 100, { motion: m("pop", 1.6, "wiggle") }),
      text("title", 270, 290, 420, 46, "playful", 26, "#0e5a66", { motion: m("fade", .3) }),
      text("names", 270, 400, 460, 150, "groovy", 54, "#ff6f61", { effect: "sticker", colour2: "#ffffff", motion: m("pop", .7, "float") }),
      ...details("#0e3a4a", "cairo", 550),
    ],
  }) },
  { key: "gahwa", ar: "جمعة قهوة", en: "Coffee gathering", tags: "coffee gahwa gathering majlis casual friends family", build: () => ({
    v: 1, desk: "#e9dfd1", opening: "envelope",
    bg: bg("#f5ecdf", "#6b4226", { texture: "linen", textureColour: "#6b4226", textureStrength: .3, border: "rope", borderColour: "#a47148", borderWidth: 2, borderInset: 22 }),
    envelope: env("#6b4226", { liner: "#e3c9a0", seal: "wax", sealColour: "#3e2414" }),
    layers: [
      ornament("dallah", 270, 200, 120, 180, "#a47148", "#6b4226", { motion: m("drop", .3, "sway") }),
      sticker("c-teacup-without-handle", 400, 260, 56, { motion: m("pop", .9) }),
      text("title", 270, 345, 420, 44, "kufi", 24, "#6b4226", { motion: m("fade", .4) }),
      text("names", 270, 450, 440, 140, "ruqaa", 48, "#3e2414", { motion: m("rise", .7) }),
      ...details("#3e2414", "classic", 590),
    ],
  }) },
];

export function blankScene(colour = "#fbf9f4", ink = "#222222"): Scene {
  return {
    v: 1, desk: "#ece8e1", opening: "envelope", bg: defaultBackground(colour, ink), envelope: defaultEnvelope("#e9e3d8"),
    layers: [
      text("title", 270, 250, 420, 44, "cairo", 18, ink, { motion: m("fade", .2) }),
      text("names", 270, 380, 440, 150, "serif", 52, ink, { motion: m("rise", .5) }),
      ...details(ink, "cairo", 580),
    ],
  };
}

export function templateScene(key: string) {
  const template = sceneTemplates.find(t => t.key === key);
  return template ? { ...template.build(), style: key } : null;
}

// Drafts from the earlier studio become editable scenes on first open.
export function legacyToScene(inv: Invitation): Scene {
  const d = inv.design;
  const scene = blankScene(d.paper, d.ink);
  scene.bg.shape = d.paperShape && d.paperShape !== "custom" ? d.paperShape : "rectangle";
  scene.bg.border = d.finish === "frame" ? "double" : d.finish === "ornament" ? "deco" : "none";
  scene.bg.borderColour = d.accent;
  scene.envelope.colour = d.envelopeColour ?? d.accent;
  scene.opening = inv.opening ?? (d.presentation === "stationery" ? "envelope" : "reveal");
  if (inv.artwork) {
    if (inv.artworkMode === "card") {
      scene.bg.photo = inv.artwork;
      scene.bg.photoFit = "contain";
      scene.layers = [];
    } else if (inv.artworkMode === "background") scene.bg.photo = inv.artwork;
    else scene.layers.unshift({
      id: newId(), kind: "photo", src: inv.artwork, x: 270, y: d.layout === "ground" ? 785 : 164, w: 476, h: 238, rotation: 0, opacity: 1,
      motion: motion("fade", 0), mask: "none", filter: "none", fit: "contain", zoom: 1, panX: 0, panY: 0,
    });
  }
  const placements = d.composition?.text;
  if (placements) {
    scene.layers = scene.layers.filter(layer => layer.kind !== "text");
    for (const [field, box] of Object.entries(placements)) {
      scene.layers.push(text(field, box.x, box.y, box.width, box.height, box.font ?? d.font, box.size, box.colour ?? d.ink, {
        align: box.align === "left" ? "start" : box.align === "right" ? "end" : "center", motion: motion("fade", .3),
      }));
    }
  } else for (const layer of scene.layers) if (layer.kind === "text") layer.font = layer.field === "names" ? d.font : layer.font;
  return scene;
}
export type { Motion };
