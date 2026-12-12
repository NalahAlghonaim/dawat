import {
  dateLabel,
  timeLabel,
  type Design,
  type Invitation,
} from "./invitation";
import { loadImage } from "./references";
import { compositionFields, type ArtworkMotion } from "./composition";
export const WIDTH = 1080,
  HEIGHT = 1920,
  SECONDS = 14;
const W = 540,
  H = 960;
type Ctx = CanvasRenderingContext2D;
export type Layers = {
  paper: string;
  art: HTMLCanvasElement;
  names: HTMLCanvasElement;
  wording: HTMLCanvasElement;
  heading: HTMLCanvasElement;
  details: HTMLCanvasElement;
  foreground?: { surface: HTMLCanvasElement; motion: ArtworkMotion; colour: string };
};
const images = new Map<string, Promise<HTMLImageElement>>();
function imageFor(src: string) {
  if (src.startsWith("data:")) return loadImage(src);
  if (!images.has(src))
    images.set(
      src,
      loadImage(src).catch((e) => {
        images.delete(src);
        throw e;
      }),
    );
  return images.get(src)!;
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
export function ornaments(c: Ctx, d: Design) {
  c.save();
  c.strokeStyle = d.accent;
  c.fillStyle = d.accent;
  if (d.motif === "ribbon" || d.motif === "scholar") {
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
    if (lines.length * lineHeight <= maxHeight) break;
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

export async function makeLayers(
  inv: Invitation,
  width = WIDTH,
): Promise<Layers> {
  await Promise.all([
    document.fonts.load("24px Amiri"),
    document.fonts.load("18px PlexArabic"),
  ]);
  const { design: d, facts: f, language: l } = inv;
  const art = layer(width),
    heading = layer(width),
    names = layer(width),
    wording = layer(width),
    details = layer(width);
  const c = art.ctx;
  if (inv.artwork) {
    const img = await imageFor(inv.artwork);
    if (inv.artworkMode === "panel") {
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
      c.drawImage(img, 0, 0, W, H);
      if (d.tintArtwork) {
        c.fillStyle = d.paper;
        c.globalAlpha = 0.3;
        c.fillRect(0, 0, W, H);
        c.globalAlpha = 1;
      }
    }
  } else if (d.composition) {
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
      if (crown && (d.motif === "scholar" || d.motif === "ribbon")) {
        c.translate(0, -610);
      } else if (crown) {
        c.translate(0, H);
        c.scale(1, -1);
      }
      ornaments(c, d);
    }
    c.restore();
  }
  if (d.finish === "frame" || d.finish === "ornament") {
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
  const serif = l === "ar" ? "Amiri, serif" : "Georgia, serif";
  const sans = "PlexArabic, Arial, sans-serif";
  for (const item of [heading, names, wording, details])
    item.ctx.fillStyle = d.ink;
  if (d.composition) {
    const surfaces = { title: heading, names, wording, date: details, time: details, venue: details };
    const values = { ...f, date: dateLabel(f, l), time: timeLabel(f.time, l) };
    for (const field of compositionFields) {
      const box = d.composition.text[field];
      textBlock(
        surfaces[field].ctx, values[field], box.y, box.height, box.size, box.width,
        d.font === "classic" ? serif : sans, l, box.x, box.align,
      );
    }
  } else {
    textBlock(heading.ctx, f.title, 123 + offset, 75, 25, 428, serif, l);
    textBlock(
      names.ctx,
      f.names,
      258 + offset,
      149,
      66,
      447,
      d.font === "classic" ? serif : sans,
      l,
    );
    textBlock(wording.ctx, f.wording, 393 + offset, 116, 24, 411, serif, l);
    rule(details.ctx, 478 + offset, d);
    textBlock(details.ctx, dateLabel(f, l), 534 + offset, 56, 23, 435, serif, l);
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
  return {
    paper: d.paper,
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
export function drawFrame(
  canvas: HTMLCanvasElement,
  layers: Layers,
  seconds = SECONDS,
) {
  const ctx = canvas.getContext("2d")!;
  const w = canvas.width,
    h = canvas.height;
  ctx.fillStyle = layers.paper;
  ctx.fillRect(0, 0, w, h);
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
  if (layers.foreground) {
    const { surface, motion, colour } = layers.foreground;
    const entrance = reveal(seconds, 0.1, 2.8);
    const lift = motion.kind === "descend" ? -(1 - entrance) * h * 0.3
      : motion.kind === "float" ? Math.sin(seconds * Math.PI / 3) * h * 0.006 : 0;
    ctx.save();
    ctx.globalAlpha = entrance * (motion.kind === "pulse" ? 0.9 + 0.1 * Math.sin(seconds * 1.4) : 1);
    if (motion.glow) {
      ctx.shadowColor = colour;
      ctx.shadowBlur = (10 + 8 * (0.5 + 0.5 * Math.sin(seconds * 1.4))) * w / W;
    }
    ctx.drawImage(surface, 0, lift, w, h);
    ctx.restore();
  }
  paint(layers.heading, 0.12, 1.35, 0.006);
  paint(layers.names, 0.6, 1.85, 0.012);
  paint(layers.wording, 1.5, 1.55, 0.008);
  paint(layers.details, 2.65, revealSeconds - 2.65, 0.006);
  ctx.globalAlpha = 1;
}
export function poster(layers: Layers, includeForeground = true) {
  const canvas = document.createElement("canvas");
  canvas.width = layers.art.width;
  canvas.height = layers.art.height;
  drawFrame(canvas, includeForeground ? layers : { ...layers, foreground: undefined });
  return canvas;
}
