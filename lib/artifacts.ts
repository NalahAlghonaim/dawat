import { motifs, type Motif, type Invitation } from "./invitation";
import { validDrawingPath } from "./composition";

export const maxVisualArtifacts = 5;
export interface VisualArtifact {
  id: string;
  label: string;
  kind: "motif" | "vector" | "image";
  motif: Motif;
  path: string;
  prompt: string;
  image?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  colour: string;
  fill?: boolean;
  strokeWidth?: number;
  tint?: boolean;
  tintStrength?: number;
  hidden?: boolean;
  locked?: boolean;
  animation?: { delay: number; duration: number; amount: number };
  referenceIndex?: number;
  motion: "still" | "float" | "pulse" | "descend";
}

export const artifactSchema = {
  type: "array",
  items: {
    type: "object",
    properties: {
      label: { type: "string" },
      kind: { type: "string", enum: ["motif", "vector", "image"] },
      motif: { type: "string", enum: motifs },
      path: { type: "string" }, prompt: { type: "string" },
      x: { type: "number" }, y: { type: "number" },
      width: { type: "number" }, height: { type: "number" },
      rotation: { type: "number" }, opacity: { type: "number" },
      colour: { type: "string", pattern: "^#[a-fA-F0-9]{6}$" },
      referenceIndex: { type: "integer" },
      animation: { type: "object", properties: { delay: { type: "number" }, duration: { type: "number" }, amount: { type: "number" } }, required: ["delay", "duration", "amount"], additionalProperties: false },
      fill: { type: "boolean" },
      strokeWidth: { type: "number" },
      motion: { type: "string", enum: ["still", "float", "pulse", "descend"] },
    },
    required: ["label", "kind", "motif", "path", "prompt", "x", "y", "width", "height", "rotation", "opacity", "colour", "fill", "strokeWidth", "referenceIndex", "animation", "motion"],
    additionalProperties: false,
  },
};

export function parseArtifacts(value: unknown, limit: number, imagesAllowed: boolean): VisualArtifact[] {
  if (!Array.isArray(value) || value.length > limit) throw Error("artifact_limit");
  return value.map((item, index) => {
    if (!item || !["motif", "vector", "image"].includes(item.kind) ||
        !motifs.includes(item.motif) || typeof item.label !== "string" ||
        !item.label.trim() || item.label.length > 80 || typeof item.prompt !== "string" ||
        item.prompt.length > 1000 || typeof item.path !== "string" ||
        !/^#[0-9a-f]{6}$/i.test(item.colour) ||
        (item.referenceIndex !== undefined && (!Number.isInteger(item.referenceIndex) || item.referenceIndex < 0 || item.referenceIndex > 5)) ||
        (item.animation !== undefined && (!item.animation || ![item.animation.delay, item.animation.duration, item.animation.amount].every(Number.isFinite) || item.animation.delay < 0 || item.animation.delay > 10 || item.animation.duration < .3 || item.animation.duration > 12 || item.animation.amount < 0 || item.animation.amount > 3)) ||
        (item.fill !== undefined && typeof item.fill !== "boolean") ||
        (item.strokeWidth !== undefined && (!Number.isFinite(item.strokeWidth) || item.strokeWidth < 0 || item.strokeWidth > 12)) ||
        ![item.x, item.y, item.width, item.height, item.rotation, item.opacity].every(Number.isFinite) ||
        item.x < 0 || item.x > 540 || item.y < 0 || item.y > 960 ||
        item.width < 20 || item.width > 540 || item.height < 20 || item.height > 960 ||
        Math.abs(item.rotation) > 180 || item.opacity < 0 || item.opacity > 1 ||
        !["still", "float", "pulse", "descend"].includes(item.motion) ||
        (item.kind === "vector" && !validDrawingPath(item.path)) ||
        (item.kind === "image" && (!imagesAllowed || !item.prompt.trim()))) throw Error("artifact");
    return { ...item, id: "artifact-" + (index + 1) };
  });
}

export function editableArtifacts(invitation: Invitation): VisualArtifact[] {
  if (invitation.artifacts?.length) return invitation.artifacts;
  const design = invitation.design;
  if (invitation.artwork || design.motif === "plain" || (design.composition && !design.composition.useMotif)) return [];
  return [{
    id: "original-ornament", label: invitation.language === "ar" ? "زخرفة القالب" : "Template ornament",
    kind: "motif", motif: design.motif, path: "", prompt: "", x: 270,
    y: design.layout === "crown" ? 170 : 790, width: 400, height: 260, rotation: 0,
    opacity: 1, colour: design.accent, motion: design.ornamentMotion ?? "still",
  }];
}
