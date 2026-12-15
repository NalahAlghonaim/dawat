import { fontKeys, type FontKey } from "./fonts";
export const compositionFields = ["title", "names", "wording", "date", "time", "venue"] as const;
export type CompositionField = (typeof compositionFields)[number];
export const minimumTextBoxes: Record<CompositionField, { width: number; height: number }> = {
  title: { width: 180, height: 50 },
  names: { width: 240, height: 88 },
  wording: { width: 280, height: 100 },
  date: { width: 180, height: 38 },
  time: { width: 100, height: 24 },
  venue: { width: 220, height: 56 },
};
export type PaletteRole = "paper" | "ink" | "accent";
export interface TextPlacement {
  fit?: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  size: number;
  align: "left" | "center" | "right";
  colour?: string;
  font?: FontKey;
}
export const textPlacementSchema = {
  type: "object",
  properties: {
    x: { type: "number" }, y: { type: "number" }, width: { type: "number" },
    height: { type: "number" }, size: { type: "number" },
    align: { type: "string", enum: ["left", "center", "right"] },
    colour: { type: "string", pattern: "^#[a-fA-F0-9]{6}$" },
    font: { type: "string", enum: [...fontKeys] },
  },
  required: ["x", "y", "width", "height", "size", "align", "colour", "font"],
  additionalProperties: false,
};
export const textCompositionSchema = {
  type: "object",
  properties: Object.fromEntries(compositionFields.map(field => [field, textPlacementSchema])),
  required: [...compositionFields],
  additionalProperties: false,
};
export interface Decoration {
  path: string;
  fill: PaletteRole | "none";
  stroke: PaletteRole | "none";
  strokeWidth: number;
  opacity: number;
}
export interface Composition {
  useMotif?: boolean;
  text: Record<CompositionField, TextPlacement>;
  decoration: Decoration[];
  artDirection?: {
    background: string;
    foreground: string;
    motion: ArtworkMotion;
  };
}
export const motifTextOffset = 259;
export function moveMotifText(composition: Composition, toCrown: boolean): Composition {
  const text = { ...composition.text };
  const shift = toCrown
    ? Math.min(motifTextOffset, ...compositionFields.map(key => 936 - text[key].y - text[key].height / 2))
    : Math.max(-motifTextOffset, ...compositionFields.map(key => 24 - text[key].y + text[key].height / 2));
  for (const key of compositionFields) text[key] = { ...text[key], y: text[key].y + shift };
  return { ...composition, text };
}

export interface ArtworkMotion {
  delay?: number;
  duration?: number;
  amount?: number;
  kind: "still" | "descend" | "float" | "pulse";
  glow: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
}
export function validDrawingPath(path: string) {
  if (path.length > 1800 || !/^M[MLCQZ0-9eE+.,\s-]+$/.test(path)) return false;
  const arity: Record<string, number> = { M: 2, L: 2, C: 6, Q: 4, Z: 0 };
  for (const [, command, coordinates] of path.matchAll(/([MLCQZ])([^MLCQZ]*)/g)) {
    const values = [...coordinates.matchAll(/[-+]?(?:\d*\.?\d+)(?:[eE][-+]?\d+)?/g)];
    const remainder = coordinates.replace(/[-+]?(?:\d*\.?\d+)(?:[eE][-+]?\d+)?/g, "").replace(/[\s,]/g, "");
    if (remainder || values.some(([n]) => !Number.isFinite(Number(n)) || Math.abs(Number(n)) > 4000)) return false;
    if (arity[command] === 0) {
      if (values.length) return false;
    } else if (!values.length || values.length % arity[command] !== 0) return false;
  }
  return true;
}

export function parseComposition(value: unknown, content?: Partial<Record<CompositionField, string>>): Composition {
  if (!value || typeof value !== "object") throw Error("composition");
  const composition = value as Composition;
  if (!composition.text || !Array.isArray(composition.decoration) ||
      composition.decoration.length > 40) throw Error("composition");
  const direction = composition.artDirection;
  if (direction) {
    const motion = direction.motion;
    if (typeof direction.background !== "string" || direction.background.length > 2400 ||
        typeof direction.foreground !== "string" || direction.foreground.length > 1800 ||
        !motion || !["still", "descend", "float", "pulse"].includes(motion.kind) ||
        typeof motion.glow !== "boolean" ||
        ![motion.x, motion.y, motion.width, motion.height].every(Number.isFinite) ||
        motion.width < 20 || motion.height < 20 || motion.width > 492 || motion.height > 450 ||
        motion.x - motion.width / 2 < 24 || motion.x + motion.width / 2 > 516 ||
        motion.y - motion.height / 2 < 24 || motion.y + motion.height / 2 > 936) throw Error("art_direction");
  }
  const boxes = compositionFields.map(field => {
    const box = composition.text[field];
    const minimum = minimumTextBoxes[field];
    if (!box || ![box.x, box.y, box.width, box.height, box.size].every(Number.isFinite) ||
        box.width < minimum.width || box.width > 492 ||
        box.height < minimum.height || box.height > 220 ||
        box.size < 10 || box.size > 96 || box.height < box.size * 1.4 ||
        box.x - box.width / 2 < 24 || box.x + box.width / 2 > 516 ||
        box.y - box.height / 2 < 24 || box.y + box.height / 2 > 936 ||
        !["left", "center", "right"].includes(box.align) ||
        (box.fit !== undefined && typeof box.fit !== "boolean") ||
        (box.colour !== undefined && !/^#[a-f0-9]{6}$/i.test(box.colour)) ||
        (box.font !== undefined && !(fontKeys as readonly string[]).includes(box.font))) throw Error("composition");
    return box;
  });
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      if (content && (!content[compositionFields[i]]?.trim() || !content[compositionFields[j]]?.trim())) continue;
      const a = boxes[i], b = boxes[j];
      if (Math.abs(a.x - b.x) < (a.width + b.width) / 2 &&
          Math.abs(a.y - b.y) < (a.height + b.height) / 2) throw Error("composition_overlap");
    }
  }
  for (const mark of composition.decoration) {
    if (!mark || typeof mark.path !== "string" || !validDrawingPath(mark.path) ||
        !["paper", "ink", "accent", "none"].includes(mark.fill) ||
        !["paper", "ink", "accent", "none"].includes(mark.stroke) ||
        !Number.isFinite(mark.strokeWidth) || mark.strokeWidth < 0 || mark.strokeWidth > 12 ||
        !Number.isFinite(mark.opacity) || mark.opacity < 0 || mark.opacity > 1) throw Error("composition");
  }
  return composition;
}

export function editableComposition(design: import("./invitation").Design): Composition {
  if (design.composition) return design.composition;
  const offset = design.layout === "crown" ? 245 : 0;
  const box = (y: number, height: number, size: number, width: number): TextPlacement =>
    ({ x: 270, y: y + offset, height, size, width, align: "center" });
  return {
    useMotif: true, decoration: [],
    text: {
      title: box(123, 75, 25, 428), names: box(258, 149, 66, 447),
      wording: box(393, 116, 24, 411), date: box(534, 56, 23, 435),
      time: box(579, 36, 17, 420), venue: box(633, 58, 22, 428),
    },
  };
}
