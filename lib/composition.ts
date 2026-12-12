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
  x: number;
  y: number;
  width: number;
  height: number;
  size: number;
  align: "left" | "center" | "right";
}
export interface Decoration {
  path: string;
  fill: PaletteRole | "none";
  stroke: PaletteRole | "none";
  strokeWidth: number;
  opacity: number;
}
export interface Composition {
  text: Record<CompositionField, TextPlacement>;
  decoration: Decoration[];
  artDirection?: {
    background: string;
    foreground: string;
    motion: ArtworkMotion;
  };
}
export interface ArtworkMotion {
  kind: "still" | "descend" | "float" | "pulse";
  glow: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
}
const placementSchema = {
  type: "object",
  properties: {
    x: { type: "number" }, y: { type: "number" },
    width: { type: "number" }, height: { type: "number" },
    size: { type: "number" },
    align: { type: "string", enum: ["left", "center", "right"] },
  },
  required: ["x", "y", "width", "height", "size", "align"],
  additionalProperties: false,
};
export const compositionSchema = {
  type: "object",
  properties: {
    artDirection: {
      type: "object",
      properties: {
        background: { type: "string" },
        foreground: { type: "string" },
        motion: {
          type: "object",
          properties: {
            kind: { type: "string", enum: ["still", "descend", "float", "pulse"] },
            glow: { type: "boolean" },
            x: { type: "number" }, y: { type: "number" },
            width: { type: "number" }, height: { type: "number" },
          },
          required: ["kind", "glow", "x", "y", "width", "height"],
          additionalProperties: false,
        },
      },
      required: ["background", "foreground", "motion"],
      additionalProperties: false,
    },
    text: {
      type: "object",
      properties: Object.fromEntries(compositionFields.map(field => [field, placementSchema])),
      required: [...compositionFields],
      additionalProperties: false,
    },
    decoration: {
      type: "array",
      items: {
        type: "object",
        properties: {
          path: { type: "string" },
          fill: { type: "string", enum: ["paper", "ink", "accent", "none"] },
          stroke: { type: "string", enum: ["paper", "ink", "accent", "none"] },
          strokeWidth: { type: "number" },
          opacity: { type: "number" },
        },
        required: ["path", "fill", "stroke", "strokeWidth", "opacity"],
        additionalProperties: false,
      },
    },
  },
  required: ["text", "decoration", "artDirection"],
  additionalProperties: false,
};

function validDrawingPath(path: string) {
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

export function parseComposition(value: unknown): Composition {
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
        !["left", "center", "right"].includes(box.align)) throw Error("composition");
    return box;
  });
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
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
