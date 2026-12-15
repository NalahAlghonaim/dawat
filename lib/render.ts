import {
  dateLabel,
  timeLabel,
  type Design,
  type Invitation,
} from "./invitation";
import { paperOutline } from "./paper";
import { fontFamily, fontLoads } from "./fonts";
import { loadImage } from "./references";
import { compositionFields, type ArtworkMotion } from "./composition";
import { drawVisual, paperPath, renderScene, type SceneVisual } from "./scene-draw";
import type { Scene } from "./scene";
export const WIDTH = 1080,
  HEIGHT = 1920,
  SECONDS = 14;
const W = 540,
  H = 960;
type Ctx = CanvasRenderingContext2D;
export type Layers = {
  paper: string;
  opening?: Invitation["opening"];
  curtainColour?: string;
  envelope?: string;
  showSeal?: boolean;
  paperMask?: HTMLCanvasElement;
  artifacts?: { surface: HTMLCanvasElement; motion: Pick<ArtworkMotion, "kind" | "glow" | "delay" | "duration" | "amount">; colour: string }[];
  art: HTMLCanvasElement;
  names: HTMLCanvasElement;
  wording: HTMLCanvasElement;
  heading: HTMLCanvasElement;
  details: HTMLCanvasElement;
  foreground?: { surface: HTMLCanvasElement; motion: Pick<ArtworkMotion, "kind" | "glow" | "delay" | "duration" | "amount">; colour: string };
  scene?: { visuals: SceneVisual[]; start: number; source: Scene };
};
const images = new Map<string, Promise<HTMLImageElement>>();
function imageFor(src: string) {
  const cached = images.get(src);
  if (cached) {
    images.delete(src);
    images.set(src, cached);
    return cached;
  }
  const pending = loadImage(src).catch(error => {
    if (images.get(src) === pending) images.delete(src);
    throw error;
  });
  if (images.size >= 3) {
    const oldest = images.keys().next().value;
    if (oldest !== undefined) images.delete(oldest);
  }
  images.set(src, pending);
  return pending;
}
function layer(width: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = Math.round((width * H) / W);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(width / W, canvas.height / H);
  return { canvas, ctx };
}
function diamond(c: Ctx, x: number, y: number, r: number) {
  c.beginPath();
  c.moveTo(x, y - r);
  c.lineTo(x + r, y);
  c.lineTo(x, y + r);
  c.lineTo(x - r, y);
  c.closePath();
  c.stroke();
}
function rule(c: Ctx, y: number, d: Design) {
  c.save();
  c.strokeStyle = d.accent;
  c.lineWidth = 1;
  if (d.finish === "ornament") diamond(c, 270, y, 3);
  c.beginPath();
  c.moveTo(239, y);
  c.lineTo(d.finish === "ornament" ? 261 : 301, y);
  if (d.finish === "ornament") {
    c.moveTo(279, y);
    c.lineTo(301, y);
  }
  c.stroke();
  c.restore();
}
function celebrationEmblem(c: Ctx, d: Design) {
  c.save();
  c.translate(270, 786);
  if (d.motif === "scholar") {
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(6, 93);
      c.quadraticCurveTo(126, 75, 153, -72);
      c.stroke();
      for (let i = 1; i <= 6; i++) {
        const t = i / 7;
        const x = (1 - t) ** 2 * 6 + 2 * (1 - t) * t * 126 + t * t * 153;
        const y = (1 - t) ** 2 * 93 + 2 * (1 - t) * t * 75 - t * t * 72;
        for (const flip of [-1, 1]) {
          c.save();
          c.translate(x, y);
          c.rotate(-t - 0.15 + flip * 0.56);
          c.beginPath();
          c.moveTo(0, 0);
          c.quadraticCurveTo(8, -8, 21, 0);
          c.quadraticCurveTo(9, 5, 0, 0);
          c.stroke();
          c.restore();
        }
      }
      c.restore();
    }
    c.fillStyle = d.ink;
    c.beginPath();
    c.moveTo(-51, -12);
    c.lineTo(51, -12);
    c.lineTo(48, 19);
    c.quadraticCurveTo(3, 48, -48, 19);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(-86, -25);
    c.lineTo(0, -57);
    c.lineTo(86, -25);
    c.lineTo(0, 9);
    c.closePath();
    c.fill();
    c.stroke();
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(0, -26);
    c.lineTo(67, -12);
    c.lineTo(67, 23);
    c.stroke();
    for (let i = -3; i <= 3; i++) {
      c.beginPath();
      c.moveTo(67, 19);
      c.lineTo(67 + i * 1.4, 41);
      c.stroke();
    }
  } else {
    const silk = c.createLinearGradient(0, -90, 0, 75);
    silk.addColorStop(0, d.accent);
    silk.addColorStop(0.35, d.paper);
    silk.addColorStop(0.6, d.accent);
    silk.addColorStop(1, d.paper);
    c.fillStyle = silk;
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      c.beginPath();
      c.moveTo(0, -17);
      c.bezierCurveTo(26, -63, 84, -96, 109, -72);
      c.bezierCurveTo(137, -34, 76, -23, 0, -8);
      c.closePath();
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(4, -18);
      c.bezierCurveTo(49, -47, 79, -68, 105, -69);
      c.stroke();
      c.beginPath();
      c.moveTo(0, -13);
      c.bezierCurveTo(33, 33, 87, 31, 114, 58);
      c.lineTo(94, 56);
      c.lineTo(88, 72);
      c.bezierCurveTo(69, 43, 18, 42, -4, -4);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }
    c.fillStyle = d.accent;
    c.beginPath();
    c.ellipse(0, -13, 10, 8, -0.2, 0, 2 * Math.PI);
    c.fill();
    for (const x of [-13, 13]) {
      c.lineWidth = 2.4;
      c.beginPath();
      c.ellipse(x, 50, 21, 24, x / 35, 0, Math.PI * 2);
      c.stroke();
      c.lineWidth = 0.65;
      c.beginPath();
      c.ellipse(x, 50, 18, 21, x / 35, 0, Math.PI * 2);
      c.stroke();
    }
  }
  c.restore();
}
function chandelier(c: Ctx, d: Design) {
  c.translate(270, 792);
  c.lineCap = "round";
  c.lineJoin = "round";
  c.lineWidth = 1.25;
  c.stroke(new Path2D("M0 -180 V-95 M-8 -92 Q0 -103 8 -92 Q0 -77 -8 -92 M0 -84 V60"));
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    for (const [reach, level] of [[46, -52], [81, -32], [114, -12]]) {
      c.lineWidth = 1.65;
      c.stroke(new Path2D(`M0 39 C24 52 ${reach - 24} ${level + 62} ${reach} ${level + 50} Q${reach + 13} ${level + 39} ${reach} ${level + 32} V${level + 18}`));
      c.lineWidth = 0.95;
      c.fillStyle = d.paper;
      c.fillRect(reach - 2.4, level, 4.8, 18);
      c.strokeRect(reach - 2.4, level, 4.8, 18);
      c.stroke(new Path2D(`M${reach - 8} ${level + 18} Q${reach} ${level + 25} ${reach + 8} ${level + 18} Z`));
      c.beginPath();
      c.ellipse(reach, level - 5, 2.2, 4.2, 0.18, 0, 2 * Math.PI);
      c.fillStyle = d.accent;
      c.fill();
      const strandY = level + 54;
      c.stroke(new Path2D(`M0 0 Q${reach / 2} ${strandY + 26} ${reach} ${level + 32} M${reach - 10} ${strandY - 1} v13`));
      diamond(c, reach - 10, strandY + 17, 3.1);
    }
    c.restore();
  }
  for (const [y, radius] of [[-68, 4], [-39, 6], [5, 3], [42, 8], [57, 4]]) {
    c.fillStyle = d.paper;
    c.beginPath();
    c.ellipse(0, y, radius * 1.4, radius, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
  diamond(c, 0, 70, 6);
}
function jasmine(c: Ctx, d: Design) {
  c.translate(270, 795);
  c.lineCap = "round";
  c.lineWidth = 1.5;
  c.stroke(new Path2D("M-155 50 Q-88 62 -16 7 T146 -29 M-76 39 Q-85 6 -103 -6 M-20 10 Q-21 -22 -37 -43 M53 -24 Q86 -5 106 8"));
  for (const [x, y, angle] of [[-121, 48, -0.66], [-69, 36, 0.46], [-42, 23, -1.2], [8, -6, 0.58], [49, -24, -0.97], [115, -31, -0.8]]) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.fillStyle = d.paper;
    const leaf = new Path2D("M0 0 Q10 -12 28 -6 Q18 6 0 0Z");
    c.fill(leaf);
    c.stroke(leaf);
    c.lineWidth = 0.65;
    c.stroke(new Path2D("M0 0 Q11 -4 23 -5"));
    c.restore();
  }
  for (const [x, y, radius, turn] of [[-104, -7, 18, 0.3], [-36, -45, 26, -0.5], [107, 9, 21, 0.12], [145, -30, 12, -0.2]]) {
    c.save();
    c.translate(x, y);
    c.scale(radius, radius);
    c.rotate(turn);
    c.lineWidth = 0.055;
    const petal = new Path2D("M0 0 C-0.33 -0.2 -0.5 -0.93 -0.06 -1.1 C0.39 -1.01 0.37 -0.38 0 0Z");
    c.fillStyle = d.paper;
    for (let index = 0; index < 5; index++) {
      c.rotate(2 * Math.PI / 5);
      c.fill(petal);
      c.stroke(petal);
      c.stroke(new Path2D("M0 -0.16 Q-0.07 -0.36 -0.04 -0.57"));
    }
    c.beginPath();
    c.arc(0, 0, 0.12, 0, Math.PI * 2);
    c.fillStyle = d.accent;
    c.fill();
    c.restore();
  }
}
export function ornaments(c: Ctx, d: Design) {
  c.save();
  c.strokeStyle = d.accent;
  c.fillStyle = d.accent;
  if (d.motif === "chandelier") {
    chandelier(c, d);
  } else if (d.motif === "jasmine") {
    jasmine(c, d);
  } else if (d.motif === "ribbon" || d.motif === "scholar") {
    celebrationEmblem(c, d);
  } else if (d.motif === "weave") {
    for (let x = 114; x <= 426; x += 39) {
      c.lineWidth = 1.2;
      diamond(c, x, 786, 19.5);
      diamond(c, x, 786, 7);
    }
    c.fillRect(103, 755, 334, 1);
    c.fillRect(103, 816, 334, 1);
  } else if (d.motif === "arch") {
    for (const inset of [88, 98]) {
      c.lineWidth = inset === 88 ? 1.7 : 0.7;
      c.beginPath();
      c.moveTo(inset, 886);
      c.lineTo(inset, 808);
      c.bezierCurveTo(inset, 743, 205, 721, 270, 663 + inset - 88);
      c.bezierCurveTo(335, 721, W - inset, 743, W - inset, 808);
      c.lineTo(W - inset, 886);
      c.stroke();
    }
    diamond(c, 270, 767, 4);
  } else if (d.motif === "petals") {
    for (const [x, y, size] of [
      [220, 792, 56],
      [310, 767, 39],
    ]) {
      c.save();
      c.translate(x, y);
      for (let i = 0; i < 7; i++) {
        c.rotate((Math.PI * 2) / 7);
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(
          -size * 0.65,
          -size * 0.65,
          -size * 0.25,
          -size * 1.08,
          0,
          -size,
        );
        c.bezierCurveTo(
          size * 0.46,
          -size * 1.04,
          size * 0.45,
          -size * 0.46,
          0,
          0,
        );
        c.stroke();
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(-size * 0.15, -size * 0.42, 0, -size * 0.88);
        c.stroke();
      }
      c.restore();
    }
  } else if (d.motif === "plain") {
    rule(c, 810, d);
  }
  c.restore();
}
function splitLines(c: Ctx, text: string, max: number) {
  const lines: string[] = [];
  let line = "";
  for (const para of text.split("\n")) {
    for (const word of para.split(/\s+/u).filter(Boolean)) {
      if (c.measureText(word).width > max) {
        if (line) lines.push(line);
        line = "";
        for (const part of new Intl.Segmenter(undefined, {
          granularity: "grapheme",
        }).segment(word)) {
          if (line && c.measureText(line + part.segment).width > max) {
            lines.push(line);
            line = "";
          }
          line += part.segment;
        }
      } else if (line && c.measureText(line + " " + word).width > max) {
        lines.push(line);
        line = word;
      } else line = line ? line + " " + word : word;
    }
    if (line) lines.push(line);
    line = "";
  }
  return lines;
}
function textBlock(
  c: Ctx,
  text: string,
  center: number,
  maxHeight: number,
  size: number,
  maxWidth: number,
  family: string,
  lang: string,
  x = W / 2,
  align: "left" | "center" | "right" = "center",
  autoFit = true,
) {
  if (!text) return;
  c.direction = lang === "ar" ? "rtl" : "ltr";
  c.textAlign = align;
  c.textBaseline = "alphabetic";
  let lines: string[] = [];
  let lineHeight = 0;
  for (; size >= 9; size -= 0.5) {
    c.font = size + "px " + family;
    lines = splitLines(c, text, maxWidth);
    lineHeight = size * 1.57;
    if (!autoFit || lines.length * lineHeight <= maxHeight) break;
  }
  const measure = c.measureText(lang === "ar" ? "نورة وخالد" : "Ag");
  const shift =
    (measure.actualBoundingBoxAscent - measure.actualBoundingBoxDescent) / 2;
  lines.forEach((line, i) =>
    c.fillText(
      line,
      align === "left" ? x - maxWidth / 2 : align === "right" ? x + maxWidth / 2 : x,
      center + (i - (lines.length - 1) / 2) * lineHeight + shift,
    ),
  );
}
let engravingMask: HTMLCanvasElement | undefined;
async function gardenMask() {
  if (engravingMask) return engravingMask;
  const original = await imageFor("/art/najd.webp");
  const mask = document.createElement("canvas");
  mask.width = original.naturalWidth;
  mask.height = original.naturalHeight;
  const ctx = mask.getContext("2d")!;
  ctx.drawImage(original, 0, 0);
  const pixels = ctx.getImageData(0, 0, mask.width, mask.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const light =
      0.2126 * pixels.data[i] +
      0.7152 * pixels.data[i + 1] +
      0.0722 * pixels.data[i + 2];
    pixels.data[i + 3] = Math.max(0, 249 - light) * 1.5;
  }
  ctx.putImageData(pixels, 0, 0);
  engravingMask = mask;
  return mask;
}

async function sceneLayers(inv: Invitation, scene: Scene, width: number, htmlMerge = false): Promise<Layers> {
  const { art, visuals, height } = await renderScene(inv, scene, width, htmlMerge);
  const blank = document.createElement("canvas");
  blank.width = blank.height = 1;
  let paperMask: HTMLCanvasElement | undefined;
  if (scene.bg.shape !== "rectangle") {
    paperMask = document.createElement("canvas");
    paperMask.width = width;
    paperMask.height = height;
    const m = paperMask.getContext("2d")!;
    m.scale(width / W, height / H);
    m.fill(paperPath(scene.bg.shape));
  }
  const envelope = scene.opening === "envelope" ? scene.envelope.colour : undefined;
  return {
    paper: scene.bg.colour,
    opening: scene.opening === "unfold" || scene.opening === "gatefold" ? "curtain" : scene.opening,
    curtainColour: scene.envelope.colour,
    envelope,
    showSeal: scene.envelope.seal !== "none",
    paperMask,
    art,
    heading: blank, names: blank, wording: blank, details: blank,
    scene: { visuals, start: envelope ? revealSeconds - .4 : scene.opening === "curtain" || scene.opening === "unfold" || scene.opening === "gatefold" ? 1.2 : .3, source: scene },
  };
}

export async function makeLayers(
  inv: Invitation,
  width = WIDTH,
  htmlMerge = false,
): Promise<Layers> {
  if (inv.scene) return sceneLayers(inv, inv.scene, width, htmlMerge);
  const { design: d, facts: f, language: l } = inv;
  const serif = l === "ar" ? "Amiri, serif" : "Georgia, serif";
  const sans = "PlexArabic, Arial, sans-serif";
  const displayFamily = fontFamily(d.font, l);
  const selectedFonts = Object.values(d.composition?.text ?? {}).map(box => box.font);
  const fonts = ["18px PlexArabic", ...(l === "ar" ? ["24px Amiri"] : []), ...fontLoads([d.font, ...selectedFonts])];
  await Promise.all(fonts.map(font => document.fonts.load(font)));
  const art = layer(width),
    heading = layer(width),
    names = layer(width),
    wording = layer(width),
    details = layer(width);
  const animateMotif = !inv.artwork && (!d.composition || d.composition.useMotif) &&
    d.motif !== "plain" && ((d.ornamentMotion && d.ornamentMotion !== "still") || d.ornamentGlow);
  const motifLayer = animateMotif ? layer(width) : null;
  const c = art.ctx;
  const ownCard = Boolean(inv.artwork) && inv.artworkMode === "card";
  if (inv.artwork) {
    const img = await imageFor(inv.artwork);
    if (ownCard) {
      // The host's own finished invitation: fit it whole, never crop or stretch it.
      const probe = document.createElement("canvas");
      probe.width = probe.height = 1;
      const pixel = probe.getContext("2d")!;
      pixel.drawImage(img, 0, 0, 4, 4, 0, 0, 1, 1);
      const [r, g, b] = pixel.getImageData(0, 0, 1, 1).data;
      c.fillStyle = "rgb(" + r + "," + g + "," + b + ")";
      c.fillRect(0, 0, W, H);
      const scale = Math.min(W / img.width, H / img.height);
      const w = img.width * scale, h = img.height * scale;
      c.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    } else if (inv.artworkMode === "panel") {
      const scale = Math.min((W - 64) / img.width, 238 / img.height);
      const h = img.height * scale,
        w = img.width * scale;
      c.drawImage(
        img,
        (W - w) / 2,
        (d.layout === "ground" ? 785 : 164) - h / 2,
        w,
        h,
      );
    } else {
      const transform = inv.artworkTransform ?? { x: W / 2, y: H / 2, scale: 1, rotation: 0, opacity: 1 };
      c.save();
      c.translate(transform.x, transform.y);
      c.rotate(transform.rotation * Math.PI / 180);
      c.scale(transform.scale, transform.scale);
      c.globalAlpha = transform.opacity;
      // Cover the paper without distorting the artwork's proportions.
      const cover = Math.max(W / img.width, H / img.height);
      c.drawImage(img, -img.width * cover / 2, -img.height * cover / 2, img.width * cover, img.height * cover);
      c.restore();
      if (d.tintArtwork) {
        c.fillStyle = d.paper;
        c.globalAlpha = 0.3;
        c.fillRect(0, 0, W, H);
        c.globalAlpha = 1;
      }
    }
  } else if (d.composition && !d.composition.useMotif) {
    for (const mark of d.composition.decoration) {
      c.save();
      c.globalAlpha = mark.opacity;
      c.lineWidth = mark.strokeWidth;
      c.lineCap = "round";
      c.lineJoin = "round";
      const path = new Path2D(mark.path);
      if (mark.fill !== "none") {
        c.fillStyle = d[mark.fill];
        c.fill(path);
      }
      if (mark.stroke !== "none" && mark.strokeWidth > 0) {
        c.strokeStyle = d[mark.stroke];
        c.stroke(path);
      }
      c.restore();
    }
  } else {
    const c = motifLayer?.ctx ?? art.ctx;
    c.save();
    const crown = d.layout === "crown";
    if (d.motif === "garden") {
      const width = d.finish === "ornament" ? 470 : 395;
      const height = (width * 2) / 3;
      c.drawImage(
        await gardenMask(),
        (W - width) / 2,
        (crown ? 164 : 788) - height / 2,
        width,
        height,
      );
      c.globalCompositeOperation = "source-in";
      c.fillStyle = d.accent;
      c.fillRect(0, 0, W, H);
    } else {
      if (crown && (d.motif === "scholar" || d.motif === "ribbon" || d.motif === "chandelier")) {
        c.translate(0, -610);
      } else if (crown) {
        c.translate(0, H);
        c.scale(1, -1);
      }
      ornaments(c, d);
    }
    c.restore();
  }
  if (!ownCard && (d.finish === "frame" || d.finish === "ornament")) {
    c.strokeStyle = d.accent;
    c.lineWidth = 1;
    c.strokeRect(23, 23, W - 46, H - 46);
    if (d.finish === "ornament") {
      c.lineWidth = 0.55;
      c.strokeRect(29, 29, W - 58, H - 58);
      for (const x of [29, W - 29])
        for (const y of [29, H - 29]) {
          c.fillStyle = d.paper;
          c.fillRect(x - 5, y - 5, 10, 10);
          diamond(c, x, y, 5);
        }
    }
  }
  const offset = d.layout === "crown" ? 245 : 0;
  for (const item of [heading, names, wording, details])
    item.ctx.fillStyle = d.ink;
  if (ownCard) {
    // Text is already printed on the host's card. Details still reach guests on the guest page.
  } else if (d.composition) {
    const surfaces = { title: heading, names, wording, date: details, time: details, venue: details };
    const values = { ...f, date: dateLabel(f, l, inv.calendar), time: timeLabel(f.time, l) };
    for (const field of compositionFields) {
      const box = d.composition.text[field];
      surfaces[field].ctx.fillStyle = /^#[0-9a-f]{6}$/i.test(box.colour ?? "") ? box.colour! : d.ink;
      const family = box.font ? fontFamily(box.font, l) : undefined;
      textBlock(
        surfaces[field].ctx, values[field], box.y, box.height, box.size, box.width,
        family ?? (field === "title" || field === "names" ? displayFamily : d.font === "modern" ? sans : serif),
        l, box.x, box.align, box.fit !== false,
      );
    }
  } else {
    textBlock(heading.ctx, f.title, 123 + offset, 75, 25, 428, displayFamily, l);
    textBlock(
      names.ctx,
      f.names,
      258 + offset,
      149,
      66,
      447,
      displayFamily,
      l,
    );
    textBlock(wording.ctx, f.wording, 393 + offset, 116, 24, 411, serif, l);
    rule(details.ctx, 478 + offset, d);
    textBlock(details.ctx, dateLabel(f, l, inv.calendar), 534 + offset, 56, 23, 435, serif, l);
    textBlock(
      details.ctx,
      timeLabel(f.time, l),
      579 + offset,
      36,
      17,
      420,
      sans,
      l,
    );
    textBlock(details.ctx, f.venue, 633 + offset, 58, 22, 428, serif, l);
  }
  let foreground: Layers["foreground"];
  if (motifLayer) {
    foreground = {
      surface: motifLayer.canvas,
      motion: { kind: d.ornamentMotion ?? "still", glow: Boolean(d.ornamentGlow) },
      colour: d.accent,
    };
  }
  const motion = d.composition?.artDirection?.motion;
  if (inv.foreground && motion) {
    const source = await imageFor(inv.foreground);
    const surface = layer(width);
    const scale = Math.min(motion.width / source.width, motion.height / source.height);
    const drawnWidth = source.width * scale;
    const drawnHeight = source.height * scale;
    surface.ctx.drawImage(source, motion.x - drawnWidth / 2, motion.y - drawnHeight / 2, drawnWidth, drawnHeight);
    foreground = { surface: surface.canvas, motion, colour: d.accent };
  }
  let paperMask: HTMLCanvasElement | undefined;
  const outline = ownCard ? null : paperOutline(d);
  if (outline) {
    const mask = layer(width);
    if (inv.artwork && inv.artworkMode !== "panel") {
      mask.ctx.drawImage(art.canvas, 0, 0, W, H);
      const sample = mask.ctx.getImageData(0, 0, 1, 1).data;
      if (sample[3] > 240) {
        mask.ctx.globalCompositeOperation = "destination-in";
        mask.ctx.fill(new Path2D(outline));
      }
    } else mask.ctx.fill(new Path2D(outline));
    paperMask = mask.canvas;
    for (const surface of [art, heading, names, wording, details]) {
      surface.ctx.globalCompositeOperation = "destination-in";
      surface.ctx.drawImage(paperMask, 0, 0, W, H);
      surface.ctx.globalCompositeOperation = "source-over";
    }
  }
  const artifacts: NonNullable<Layers["artifacts"]> = [];
  for (const artifact of (inv.artifacts ?? []).slice(0, 5 - (inv.artwork ? 1 : 0) - (inv.foreground ? 1 : 0))) {
    if (artifact.hidden || artifact.opacity <= 0 || (artifact.kind === "image" && !artifact.image)) continue;
    const surface = layer(width);
    const context = surface.ctx;
    context.translate(artifact.x, artifact.y);
    context.rotate(artifact.rotation * Math.PI / 180);
    context.globalAlpha = artifact.opacity;
    context.strokeStyle = artifact.colour;
    context.fillStyle = artifact.colour;
    if (artifact.kind === "image" && artifact.image) {
      const image = await imageFor(artifact.image);
      const scale = Math.min(artifact.width / image.width, artifact.height / image.height);
      context.drawImage(image, -image.width * scale / 2, -image.height * scale / 2, image.width * scale, image.height * scale);
      if (artifact.tint) {
        context.globalCompositeOperation = "source-atop";
        context.globalAlpha = Math.max(0, Math.min(1, artifact.tintStrength ?? .35));
        context.fillRect(-W, -H, W * 2, H * 2);
        context.globalCompositeOperation = "source-over";
      }
    } else if (artifact.kind === "vector") {
      context.scale(artifact.width / W, artifact.height / H);
      context.translate(-W / 2, -H / 2);
      context.lineWidth = artifact.strokeWidth ?? 1.5;
      const path = new Path2D(artifact.path);
      if (artifact.fill) context.fill(path);
      if (context.lineWidth > 0) context.stroke(path);
    } else if (artifact.motif === "garden") {
      context.drawImage(await gardenMask(), -artifact.width / 2, -artifact.height / 2, artifact.width, artifact.height);
      context.globalCompositeOperation = "source-in";
      context.fillRect(-W, -H, W * 2, H * 2);
    } else {
      context.scale(artifact.width / 400, artifact.height / 260);
      context.translate(-270, -790);
      ornaments(context, { ...d, accent: artifact.colour, motif: artifact.motif });
    }
    artifacts.push({ surface: surface.canvas, colour: artifact.colour, motion: { kind: artifact.motion, glow: false, ...artifact.animation } });
  }
  return {
    artifacts,
    opening: inv.opening,
    curtainColour: d.envelopeColour ?? d.accent,
    showSeal: d.showSeal,
    paperMask,
    paper: d.paper,
    envelope: d.presentation === "stationery" ? d.envelopeColour ?? d.accent : undefined,
    foreground,
    art: art.canvas,
    heading: heading.canvas,
    names: names.canvas,
    wording: wording.canvas,
    details: details.canvas,
  };
}

export const revealSeconds = 4.5;
function reveal(time: number, start: number, duration: number) {
  const t = Math.max(0, Math.min(1, (time - start) / duration));
  return t * t * t * (10 + t * (6 * t - 15));
}
const stationeryPosters = new WeakMap<Layers, HTMLCanvasElement>();
export function drawFrame(
  canvas: HTMLCanvasElement,
  layers: Layers,
  seconds = Number.POSITIVE_INFINITY,
  stationery = true,
) {
  const ctx = canvas.getContext("2d")!;
  const w = canvas.width,
    h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  if (layers.envelope && stationery && seconds < revealSeconds) {
    const progress = reveal(seconds, 0.65, 2.65);
    ctx.fillStyle = layers.envelope;
    ctx.fillRect(0, 0, w, h);
    let paper = stationeryPosters.get(layers);
    if (!paper) {
      paper = document.createElement("canvas");
      paper.width = w;
      paper.height = h;
      drawFrame(paper, layers, Number.POSITIVE_INFINITY, false);
      stationeryPosters.set(layers, paper);
    }
    const depart = reveal(seconds, 2.9, 1.4);
    const cardWidth = w * (0.86 + 0.14 * depart);
    const cardHeight = h * (0.84 + 0.16 * depart);
    const cardY = h * (0.5 - progress * 0.45) * (1 - depart);
    ctx.save();
    ctx.shadowColor = "#00000035";
    ctx.shadowBlur = w * 0.025;
    ctx.drawImage(paper, (w - cardWidth) / 2, cardY, cardWidth, cardHeight);
    ctx.restore();
    const top = h * (0.64 + depart * 0.5);
    const shade = ctx.createLinearGradient(0, top, w, h);
    shade.addColorStop(0, layers.envelope);
    shade.addColorStop(0.5, layers.envelope);
    shade.addColorStop(1, "#291016");
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(w * 0.04, top);
    ctx.lineTo(w * 0.5, top + h * 0.18);
    ctx.lineTo(w * 0.96, top);
    ctx.lineTo(w * 0.96, h * 1.1);
    ctx.lineTo(w * 0.04, h * 1.1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#ffffff22";
    ctx.lineWidth = Math.max(1, w / 540);
    ctx.stroke();
    if (layers.showSeal) {
      ctx.beginPath();
      ctx.arc(w * 0.5, top + h * 0.18, w * 0.033, 0, Math.PI * 2);
      ctx.fillStyle = layers.envelope;
      ctx.fill();
      ctx.strokeStyle = "#ffffff40";
      ctx.stroke();
    }
    return;
  }
  ctx.fillStyle = layers.paper;
  ctx.fillRect(0, 0, w, h);
  if (layers.paperMask) {
    ctx.globalCompositeOperation = "destination-in";
    ctx.drawImage(layers.paperMask, 0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
  }
  function paint(
    surface: HTMLCanvasElement,
    start: number,
    duration: number,
    lift: number,
  ) {
    const amount = reveal(seconds, start, duration);
    if (!amount) return;
    ctx.globalAlpha = amount;
    ctx.drawImage(surface, 0, (1 - amount) * h * lift, w, h);
  }
  paint(layers.art, -0.55, 1.8, 0);
  if (layers.scene) {
    ctx.globalAlpha = 1;
    const time = Number.isFinite(seconds) ? seconds - layers.scene.start : seconds;
    for (const visual of layers.scene.visuals) drawVisual(ctx, visual, time, w);
    if (layers.opening === "curtain" && seconds < 2.2) {
      const opened = reveal(seconds, .2, 2);
      const panel = w * (1 - opened) / 2;
      ctx.fillStyle = layers.curtainColour ?? layers.paper;
      ctx.fillRect(0, 0, panel, h);
      ctx.fillRect(w - panel, 0, panel, h);
    }
    return;
  }
  for (const visual of [...(layers.foreground ? [layers.foreground] : []), ...(layers.artifacts ?? [])]) {
    const { surface, motion, colour } = visual;
    const staticFrame = !Number.isFinite(seconds);
    const duration = motion.duration ?? (motion.kind === "float" ? 6 : motion.kind === "pulse" ? 4.5 : 2.8);
    const delay = motion.delay ?? .1;
    const strength = motion.amount ?? 1;
    const elapsed = Math.max(0, seconds - delay);
    const entrance = staticFrame ? 1 : reveal(seconds, delay, motion.kind === "descend" ? duration : .8);
    const lift = staticFrame ? 0 : motion.kind === "descend" ? -(1 - entrance) * h * .3 * strength
      : motion.kind === "float" ? Math.sin(elapsed * Math.PI * 2 / duration) * h * .006 * strength : 0;
    ctx.save();
    ctx.globalAlpha = entrance * (!staticFrame && motion.kind === "pulse" ? 1 - Math.min(.4, .1 * strength) * (.5 + .5 * Math.sin(elapsed * Math.PI * 2 / duration)) : 1);
    if (motion.glow) {
      ctx.shadowColor = colour;
      ctx.shadowBlur = (10 + 8 * (staticFrame ? .5 : 0.5 + 0.5 * Math.sin(elapsed * Math.PI * 2 / duration))) * w / W;
    }
    ctx.drawImage(surface, 0, lift, w, h);
    ctx.restore();
  }
  paint(layers.heading, 0.12, 1.35, 0.006);
  paint(layers.names, 0.6, 1.85, 0.012);
  paint(layers.wording, 1.5, 1.55, 0.008);
  paint(layers.details, 2.65, revealSeconds - 2.65, 0.006);
  ctx.globalAlpha = 1;
  if (layers.opening === "curtain" && seconds < 2.2) {
    const opened = reveal(seconds, .2, 2);
    const panel = w * (1 - opened) / 2;
    ctx.fillStyle = layers.curtainColour ?? layers.paper;
    ctx.fillRect(0, 0, panel, h);
    ctx.fillRect(w - panel, 0, panel, h);
  }
}
export function poster(layers: Layers, includeForeground = true) {
  const canvas = document.createElement("canvas");
  canvas.width = layers.art.width;
  canvas.height = layers.art.height;
  drawFrame(canvas, includeForeground ? layers : { ...layers, foreground: undefined, artifacts: [] });
  return canvas;
}
