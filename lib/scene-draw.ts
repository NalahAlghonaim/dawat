import { dateLabel, timeLabel, type Invitation } from "./invitation";
import { fontFamily, fontLoads } from "./fonts";
import { fallbackGuest, fillMerge, hasMerge, type MergeValues } from "./merge";
import { loadImage } from "./references";
import {
  SW, SH, moves,
  type Background, type Layer, type Motion, type OrnamentLayer, type PhotoLayer, type Scene, type TextLayer, type Texture,
} from "./scene";

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

// ---------- small helpers ----------
export function seeded(seed: string | number) {
  let a = typeof seed === "number" ? seed : Array.from(seed).reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761), 1779033703);
  return () => {
    a |= 0; a = a + 0x6d2b79f5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function rgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}
export function shade(hex: string, amount: number) {
  const [r, g, b] = rgb(hex);
  const f = (c: number) => Math.round(amount >= 0 ? c + (255 - c) * amount : c * (1 + amount)).toString(16).padStart(2, "0");
  return "#" + f(r) + f(g) + f(b);
}
export function alpha(hex: string, a: number) {
  const [r, g, b] = rgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
const arabic = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/;

// ---------- sticker artwork ----------
type StickerData = Record<string, { body: string; vb: number; mono?: string; tint?: 1 }>;
let library: Promise<StickerData> | null = null;
export function stickers() {
  library ??= fetch("/library/stickers.json").then(r => {
    if (!r.ok) throw Error("library");
    return r.json() as Promise<StickerData>;
  }).catch(error => {
    library = null;
    throw error;
  });
  return library;
}
const stickerCache = new Map<string, Promise<HTMLImageElement>>();
export function stickerSvg(data: StickerData[string], tint?: string) {
  const mono = tint && (data.mono || data.tint);
  const body = mono ? (data.mono ?? data.body) : data.body;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${data.vb} ${data.vb}" width="512" height="512" style="color:${mono ? tint : "#222"}">${body.replaceAll("currentColor", mono ? tint! : "#222")}</svg>`;
}
export function stickerUrl(data: StickerData[string], tint?: string) {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(stickerSvg(data, tint));
}
async function stickerImage(asset: string, tint?: string) {
  const key = asset + "|" + (tint ?? "");
  let pending = stickerCache.get(key);
  if (!pending) {
    pending = stickers().then(all => {
      const data = all[asset];
      if (!data) throw Error("sticker");
      return loadImage(stickerUrl(data, tint));
    });
    pending.catch(() => stickerCache.delete(key));
    stickerCache.set(key, pending);
  }
  return pending;
}
const photoCache = new Map<string, Promise<HTMLImageElement>>();
function photoImage(src: string) {
  let pending = photoCache.get(src);
  if (!pending) {
    if (photoCache.size > 24) photoCache.delete(photoCache.keys().next().value!);
    pending = loadImage(src);
    pending.catch(() => photoCache.delete(src));
    photoCache.set(src, pending);
  }
  return pending;
}

// ---------- paper ----------
export function paperPath(shape: Background["shape"], inset = 0, w = SW, h = SH) {
  const p = new Path2D();
  const x0 = inset, y0 = inset, x1 = w - inset, y1 = h - inset, cw = x1 - x0;
  if (shape === "rounded") p.roundRect(x0, y0, cw, y1 - y0, Math.max(4, 30 - inset * .3));
  else if (shape === "arch" || shape === "circle") {
    const r = cw / 2;
    p.moveTo(x0, y0 + r);
    p.arc(x0 + r, y0 + r, r, Math.PI, 0);
    if (shape === "circle") {
      p.lineTo(x1, y1 - r);
      p.arc(x0 + r, y1 - r, r, 0, Math.PI);
    } else {
      p.lineTo(x1, y1);
      p.lineTo(x0, y1);
    }
    p.closePath();
  } else if (shape === "scalloped" || shape === "stamp") {
    const r = shape === "stamp" ? 7 : 13, step = shape === "stamp" ? 22 : 26;
    const edge = (ax: number, ay: number, bx: number, by: number) => {
      const len = Math.hypot(bx - ax, by - ay), n = Math.max(2, Math.round(len / step)), dx = (bx - ax) / n, dy = (by - ay) / n;
      const angle = Math.atan2(dy, dx);
      for (let i = 0; i < n; i++) {
        const cx = ax + dx * (i + .5), cy = ay + dy * (i + .5);
        if (shape === "stamp") {
          p.lineTo(cx - Math.cos(angle) * r, cy - Math.sin(angle) * r);
          p.arc(cx, cy, r, angle + Math.PI, angle, false);
        } else p.arc(cx, cy, step / 2, angle + Math.PI, angle, false);
      }
    };
    const k = shape === "stamp" ? 0 : r;
    p.moveTo(x0 + k, y0 + k);
    edge(x0 + k, y0 + k, x1 - k, y0 + k);
    edge(x1 - k, y0 + k, x1 - k, y1 - k);
    edge(x1 - k, y1 - k, x0 + k, y1 - k);
    edge(x0 + k, y1 - k, x0 + k, y0 + k);
    p.closePath();
  } else if (shape === "ticket") {
    const r = 26;
    p.moveTo(x0 + r, y0);
    p.lineTo(x1 - r, y0);
    p.arc(x1, y0, r, Math.PI, Math.PI / 2, true);
    p.lineTo(x1, (y0 + y1) / 2 - r);
    p.arc(x1, (y0 + y1) / 2, r, -Math.PI / 2, Math.PI / 2, true);
    p.lineTo(x1, y1 - r);
    p.arc(x1, y1, r, -Math.PI / 2, Math.PI, true);
    p.lineTo(x0 + r, y1);
    p.arc(x0, y1, r, 0, -Math.PI / 2, true);
    p.lineTo(x0, (y0 + y1) / 2 + r);
    p.arc(x0, (y0 + y1) / 2, r, Math.PI / 2, -Math.PI / 2, true);
    p.lineTo(x0, y0 + r);
    p.arc(x0, y0, r, Math.PI / 2, 0, true);
    p.closePath();
  } else p.rect(x0, y0, cw, y1 - y0);
  return p;
}

function star(p: Path2D, cx: number, cy: number, points: number, outer: number, inner: number, turn = -Math.PI / 2) {
  for (let i = 0; i <= points * 2; i++) {
    const r = i % 2 ? inner : outer, a = turn + i * Math.PI / points;
    if (i) p.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    else p.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  p.closePath();
}
function sparkle(p: Path2D, cx: number, cy: number, rx: number, ry = rx) {
  p.moveTo(cx, cy - ry);
  p.quadraticCurveTo(cx, cy, cx + rx, cy);
  p.quadraticCurveTo(cx, cy, cx, cy + ry);
  p.quadraticCurveTo(cx, cy, cx - rx, cy);
  p.quadraticCurveTo(cx, cy, cx, cy - ry);
  p.closePath();
}
function star8(p: Path2D, cx: number, cy: number, r: number) {
  for (const turn of [0, Math.PI / 4]) {
    for (let i = 0; i < 4; i++) {
      const a = turn + i * Math.PI / 2 + Math.PI / 4;
      if (i) p.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      else p.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    p.closePath();
  }
}

// ---------- textures ----------
function drawTexture(c: Ctx, texture: Texture, colour: string, strength: number, base: string, seed: string, w = SW, h = SH) {
  if (texture === "flat" || strength <= 0) return;
  const rand = seeded(seed + texture);
  const a = (x: number) => alpha(colour, Math.min(1, x * strength));
  c.save();
  switch (texture) {
    case "linen":
      c.lineWidth = .6;
      for (let y = 0; y < h; y += 3) { c.strokeStyle = a(.05 + rand() * .07); c.beginPath(); c.moveTo(0, y); c.lineTo(w, y + rand() * 2); c.stroke(); }
      for (let x = 0; x < w; x += 3) { c.strokeStyle = a(.04 + rand() * .05); c.beginPath(); c.moveTo(x, 0); c.lineTo(x + rand() * 2, h); c.stroke(); }
      break;
    case "grain":
    case "vellum":
      for (let i = 0; i < 9000; i++) { c.fillStyle = a(rand() * .18); c.fillRect(rand() * w, rand() * h, .9, .9); }
      if (texture === "vellum") {
        const g = c.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, "rgba(255,255,255,.35)"); g.addColorStop(1, "rgba(255,255,255,.05)");
        c.fillStyle = g; c.fillRect(0, 0, w, h);
      }
      break;
    case "kraft":
      c.fillStyle = alpha("#a0784a", .25 * strength + .1); c.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) {
        c.strokeStyle = alpha(rand() > .5 ? "#5b3b1c" : "#f3dfbf", .1 + rand() * .2 * strength);
        c.lineWidth = .5 + rand(); const x = rand() * w, y = rand() * h, l = 2 + rand() * 7, ang = rand() * TAU;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l); c.stroke();
      }
      break;
    case "marble":
      for (let v = 0; v < 9; v++) {
        let x = rand() * w, y = -20;
        c.strokeStyle = a(.12 + rand() * .3); c.lineWidth = .5 + rand() * 2.2;
        c.beginPath(); c.moveTo(x, y);
        while (y < h + 20) { x += (rand() - .45) * 40; y += 18 + rand() * 30; c.lineTo(x, y); }
        c.stroke();
      }
      break;
    case "watercolour":
      for (let i = 0; i < 16; i++) {
        const x = rand() * w, y = rand() * h, r = 60 + rand() * 180;
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, a(.22)); g.addColorStop(.7, a(.08)); g.addColorStop(1, a(0));
        c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
      }
      break;
    case "glitter":
      for (let i = 0; i < 2800; i++) {
        c.fillStyle = rand() > .6 ? `rgba(255,255,255,${.5 + rand() * .5})` : a(.3 + rand() * .7);
        const s = .6 + rand() * 1.8; c.fillRect(rand() * w, rand() * h, s, s);
      }
      break;
    case "holo": {
      const g = c.createLinearGradient(0, 0, w, h);
      ["#ffd1f5", "#c7d2ff", "#b8fff0", "#fff6b8", "#ffc8dd", "#cdb4ff"].forEach((col, i, all) => g.addColorStop(i / (all.length - 1), alpha(col, .55 * strength + .15)));
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      break;
    }
    case "chrome": {
      const g = c.createLinearGradient(0, 0, 0, h);
      [[0, "#ffffff"], [.22, "#c6ccd6"], [.45, "#5d6577"], [.47, "#e8edf4"], [.7, "#9aa3b2"], [1, "#f4f6fa"]].forEach(([s, col]) => g.addColorStop(s as number, alpha(col as string, .6 * strength + .2)));
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      break;
    }
    case "checker":
      c.fillStyle = a(.5);
      for (let y = 0, r = 0; y < h; y += 36, r++) for (let x = r % 2 * 36; x < w; x += 72) c.fillRect(x, y, 36, 36);
      break;
    case "gingham":
      c.fillStyle = a(.22);
      for (let x = 0; x < w; x += 40) c.fillRect(x, 0, 20, h);
      for (let y = 0; y < h; y += 40) c.fillRect(0, y, w, 20);
      break;
    case "grid":
      c.strokeStyle = a(.3); c.lineWidth = .8;
      for (let x = 0; x <= w; x += 27) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
      for (let y = 0; y <= h; y += 27) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      break;
    case "dots":
      c.fillStyle = a(.45);
      for (let y = 0, r = 0; y < h + 30; y += 30, r++) for (let x = r % 2 * 15; x < w + 30; x += 30) { c.beginPath(); c.arc(x, y, 3.2, 0, TAU); c.fill(); }
      break;
    case "stripes":
      c.strokeStyle = a(.3); c.lineWidth = 14;
      for (let x = -h; x < w; x += 44) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + h, 0); c.stroke(); }
      break;
    case "stars":
      for (let i = 0; i < 70; i++) { const p = new Path2D(); const r = 2 + rand() * 7; sparkle(p, rand() * w, rand() * h, r, r * 1.3); c.fillStyle = a(.3 + rand() * .6); c.fill(p); }
      break;
    case "halftone":
      c.fillStyle = a(.4);
      for (let y = 0; y < h; y += 14) for (let x = (y / 14 % 2) * 7; x < w; x += 14) { const r = 4.5 * (y / h); if (r > .3) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } }
      break;
    case "geometric": {
      c.strokeStyle = a(.32); c.lineWidth = 1;
      for (let y = 0, r = 0; y < h + 60; y += 54, r++) for (let x = r % 2 * 27; x < w + 60; x += 54) { const p = new Path2D(); star8(p, x, y, 22); c.stroke(p); }
      break;
    }
    case "waves":
      c.strokeStyle = a(.3); c.lineWidth = 1.4;
      for (let y = 10; y < h; y += 22) { c.beginPath(); for (let x = 0; x <= w; x += 6) c.lineTo(x, y + Math.sin(x / 18 + y) * 4); c.stroke(); }
      break;
    case "terrazzo":
      for (let i = 0; i < 260; i++) {
        const cols = [colour, shade(colour, .4), shade(base, -.25), "#ffffff"];
        c.fillStyle = alpha(cols[Math.floor(rand() * cols.length)], .35 + .5 * strength);
        const x = rand() * w, y = rand() * h, r = 2 + rand() * 7;
        c.beginPath(); for (let k = 0; k < 5; k++) { const ang = k / 5 * TAU + rand(); c.lineTo(x + Math.cos(ang) * r * (.6 + rand() * .6), y + Math.sin(ang) * r * (.6 + rand() * .6)); } c.fill();
      }
      break;
    case "clouds":
      for (let i = 0; i < 14; i++) {
        const x = rand() * w, y = rand() * h, r = 40 + rand() * 90;
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(255,255,255,${.55 * strength + .15})`); g.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
      }
      break;
    case "sunrays":
      c.translate(w / 2, h * 1.05); c.fillStyle = a(.22);
      for (let i = 0; i < 24; i++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, h * 1.4, i / 24 * TAU, (i + .5) / 24 * TAU); c.closePath(); c.fill(); }
      break;
  }
  c.restore();
}

export async function drawBackground(c: Ctx, scene: Scene, seed = "paper") {
  const b = scene.bg;
  c.save();
  c.clip(paperPath(b.shape));
  if (b.gradient === "none") c.fillStyle = b.colour;
  else if (b.gradient === "radial") {
    const g = c.createRadialGradient(SW / 2, SH * .4, 20, SW / 2, SH * .45, SH * .75);
    g.addColorStop(0, b.colour); g.addColorStop(1, b.colour2); c.fillStyle = g;
  } else if (b.gradient === "sunset") {
    const g = c.createLinearGradient(0, 0, 0, SH);
    g.addColorStop(0, b.colour); g.addColorStop(.55, shade(b.colour2, .25)); g.addColorStop(1, b.colour2); c.fillStyle = g;
  } else {
    const rad = (b.angle - 90) * Math.PI / 180, dx = Math.cos(rad) * SH / 2, dy = Math.sin(rad) * SH / 2;
    const g = c.createLinearGradient(SW / 2 - dx, SH / 2 - dy, SW / 2 + dx, SH / 2 + dy);
    g.addColorStop(0, b.colour); g.addColorStop(1, b.colour2); c.fillStyle = g;
  }
  c.fillRect(0, 0, SW, SH);
  if (b.gradient === "mesh") {
    const rand = seeded(seed);
    for (let i = 0; i < 4; i++) {
      const x = rand() * SW, y = rand() * SH, r = 220 + rand() * 260;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, alpha(i % 2 ? b.colour2 : shade(b.colour2, .45), .75)); g.addColorStop(1, alpha(b.colour2, 0));
      c.fillStyle = g; c.fillRect(0, 0, SW, SH);
    }
  }
  if (b.photo) {
    try {
      const img = await photoImage(b.photo);
      const s = b.photoFit === "contain" ? Math.min(SW / img.width, SH / img.height) : Math.max(SW / img.width, SH / img.height);
      c.globalAlpha = b.photoOpacity;
      c.drawImage(img, (SW - img.width * s) / 2, (SH - img.height * s) / 2, img.width * s, img.height * s);
      c.globalAlpha = 1;
    } catch { /* a missing photo leaves the paper colour */ }
  }
  drawTexture(c, b.texture, b.textureColour, b.textureStrength, b.colour, seed);
  c.restore();
  drawBorder(c, b);
}

function drawBorder(c: Ctx, b: Background) {
  if (b.border === "none") return;
  const i = b.borderInset, lw = b.borderWidth, col = b.borderColour;
  const x0 = i, y0 = i, x1 = SW - i, y1 = SH - i;
  c.save();
  c.strokeStyle = col; c.fillStyle = col; c.lineWidth = lw; c.lineJoin = "round"; c.lineCap = "round";
  const path = paperPath(b.shape === "arch" || b.shape === "circle" || b.shape === "rounded" ? b.shape : "rectangle", i);
  switch (b.border) {
    case "line": c.stroke(path); break;
    case "double": c.stroke(path); c.lineWidth = Math.max(.6, lw / 2); c.stroke(paperPath(b.shape === "arch" || b.shape === "circle" || b.shape === "rounded" ? b.shape : "rectangle", i + lw * 3 + 3)); break;
    case "dotted": c.setLineDash([0, lw * 3.2]); c.lineWidth = lw * 1.6; c.stroke(path); break;
    case "dashed": c.setLineDash([lw * 6, lw * 4]); c.stroke(path); break;
    case "stitch": c.setLineDash([7, 6]); c.lineWidth = Math.max(1, lw * .7); c.stroke(path); break;
    case "neon":
      c.shadowColor = col; c.shadowBlur = 14; c.lineWidth = lw * 1.5; c.stroke(path); c.stroke(path);
      c.shadowBlur = 0; c.strokeStyle = shade(col, .7); c.lineWidth = Math.max(1, lw * .5); c.stroke(path);
      break;
    case "rope":
      c.setLineDash([lw * 2.5, lw * 1.2]); c.lineWidth = lw * 2; c.stroke(path);
      c.setLineDash([lw * 1.2, lw * 2.5]); c.lineDashOffset = lw * 1.8; c.strokeStyle = shade(col, .35); c.stroke(path);
      break;
    case "deco": {
      const s = 26;
      c.stroke(path);
      for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
        c.beginPath(); c.moveTo(x + sx * s * 2.2, y + sy * 8); c.lineTo(x + sx * 8, y + sy * 8); c.lineTo(x + sx * 8, y + sy * s * 2.2); c.stroke();
        c.beginPath(); c.moveTo(x + sx * s * 1.4, y + sy * 16); c.lineTo(x + sx * 16, y + sy * 16); c.lineTo(x + sx * 16, y + sy * s * 1.4); c.stroke();
        const p = new Path2D(); star(p, x + sx * 30, y + sy * 30, 4, 6, 2); c.fill(p);
      }
      break;
    }
    case "scallop": {
      const r = 9; c.beginPath();
      for (let x = x0; x < x1 - 1; x += r * 2) { c.moveTo(x, y0); c.arc(x + r, y0, r, Math.PI, 0, true); c.moveTo(x, y1); c.arc(x + r, y1, r, Math.PI, 0); }
      for (let y = y0; y < y1 - 1; y += r * 2) { c.moveTo(x0, y); c.arc(x0, y + r, r, -Math.PI / 2, Math.PI / 2); c.moveTo(x1, y); c.arc(x1, y + r, r, -Math.PI / 2, Math.PI / 2, true); }
      c.stroke();
      break;
    }
    case "lace": {
      c.stroke(path);
      const r = 7;
      for (let x = x0 + r; x < x1; x += r * 2.4) for (const y of [y0 + r + 3, y1 - r - 3]) { c.beginPath(); c.arc(x, y, r * .45, 0, TAU); c.fill(); }
      for (let y = y0 + r * 3; y < y1 - r * 2; y += r * 2.4) for (const x of [x0 + r + 3, x1 - r - 3]) { c.beginPath(); c.arc(x, y, r * .45, 0, TAU); c.fill(); }
      break;
    }
    case "dots":
      for (let x = x0; x <= x1; x += 14) for (const y of [y0, y1]) { c.beginPath(); c.arc(x, y, lw, 0, TAU); c.fill(); }
      for (let y = y0 + 14; y < y1; y += 14) for (const x of [x0, x1]) { c.beginPath(); c.arc(x, y, lw, 0, TAU); c.fill(); }
      break;
    case "geometric": {
      c.lineWidth = Math.max(.8, lw * .6);
      for (let x = x0 + 12; x < x1; x += 24) for (const y of [y0, y1]) { const p = new Path2D(); star8(p, x, y, 9); c.stroke(p); }
      for (let y = y0 + 24; y < y1 - 6; y += 24) for (const x of [x0, x1]) { const p = new Path2D(); star8(p, x, y, 9); c.stroke(p); }
      break;
    }
    case "film":
      c.fillRect(0, 0, i + 16, SH); c.fillRect(SW - i - 16, 0, i + 16, SH);
      c.fillStyle = shade(col, .85);
      for (let y = 8; y < SH; y += 26) { c.beginPath(); c.roundRect(i / 2 + 2, y, 12, 14, 2); c.roundRect(SW - i / 2 - 14, y, 12, 14, 2); c.fill(); }
      break;
    case "corners": {
      const s = 54; c.lineWidth = lw * 1.4;
      for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
        c.beginPath(); c.moveTo(x, y + sy * s); c.lineTo(x, y); c.lineTo(x + sx * s, y); c.stroke();
        c.beginPath(); c.arc(x + sx * 12, y + sy * 12, 4, 0, TAU); c.fill();
      }
      break;
    }
    case "checker": {
      const s = 12;
      for (let x = 0, k = 0; x < SW; x += s, k++) { if (k % 2) { c.fillRect(x, y0 - s, s, s); c.fillRect(x, y1, s, s); } else { c.fillRect(x, y0, s, s); c.fillRect(x, y1 - s, s, s); } }
      for (let y = y0 + s, k = 0; y < y1 - s; y += s, k++) { if (k % 2) { c.fillRect(x0 - s, y, s, s); c.fillRect(x1, y, s, s); } else { c.fillRect(x0, y, s, s); c.fillRect(x1 - s, y, s, s); } }
      break;
    }
    case "zigzag": {
      const s = 10; c.beginPath();
      for (let x = x0, k = 0; x <= x1; x += s, k++) c.lineTo(x, y0 + (k % 2 ? s : 0));
      c.moveTo(x0, y1); for (let x = x0, k = 0; x <= x1; x += s, k++) c.lineTo(x, y1 - (k % 2 ? s : 0));
      c.stroke();
      break;
    }
    case "arch": {
      c.stroke(paperPath("arch", i + 10)); c.lineWidth = Math.max(.6, lw * .5); c.stroke(paperPath("arch", i + 18));
      break;
    }
  }
  c.restore();
}

// ---------- ornaments ----------
function oval(p: Path2D, x: number, y: number, rx: number, ry: number, rot: number, s: number, e: number) {
  p.moveTo(x + Math.cos(rot) * rx, y + Math.sin(rot) * rx);
  p.ellipse(x, y, Math.max(.01, rx), Math.max(.01, ry), rot, s, e);
  p.closePath();
}
function ornamentPath(o: OrnamentLayer): { fill?: Path2D; stroke?: Path2D; accent?: Path2D; accentStroke?: Path2D } {
  const w = o.w, h = o.h, hw = w / 2, hh = h / 2;
  const p = new Path2D(), a = new Path2D();
  const rand = seeded(o.id);
  switch (o.shape) {
    case "circle": oval(p, 0, 0, hw, hh, 0, 0, TAU); return { fill: p };
    case "rect": p.rect(-hw, -hh, w, h); return { fill: p };
    case "pill": p.roundRect(-hw, -hh, w, h, Math.min(hw, hh)); return { fill: p };
    case "arch": p.moveTo(-hw, hh); p.lineTo(-hw, -hh + hw); p.arc(0, -hh + hw, hw, Math.PI, 0); p.lineTo(hw, hh); p.closePath(); return { fill: p };
    case "dome": {
      p.moveTo(-hw, hh); p.lineTo(-hw, hh * .55); p.lineTo(-hw * .82, hh * .55);
      p.bezierCurveTo(-hw * .9, -hh * .1, -hw * .3, -hh * .35, 0, -hh * .62);
      p.bezierCurveTo(hw * .3, -hh * .35, hw * .9, -hh * .1, hw * .82, hh * .55);
      p.lineTo(hw, hh * .55); p.lineTo(hw, hh); p.closePath();
      a.rect(-w * .005, -hh, w * .01, hh * .42);
      oval(a, 0, -hh * .8, w * .016, w * .016, 0, 0, TAU);
      return { fill: p, accent: a };
    }
    case "heart":
      p.moveTo(0, hh * .95);
      p.bezierCurveTo(-hw * 1.05, hh * .15, -hw * .95, -hh * .95, 0, -hh * .45);
      p.bezierCurveTo(hw * .95, -hh * .95, hw * 1.05, hh * .15, 0, hh * .95);
      return { fill: p };
    case "star": star(p, 0, 0, 5, Math.min(hw, hh), Math.min(hw, hh) * .42); return { fill: p };
    case "sparkle": sparkle(p, 0, 0, hw, hh); return { fill: p };
    case "star8": star8(p, 0, 0, Math.min(hw, hh) * .9); return { fill: p };
    case "burst": star(p, 0, 0, 18, Math.min(hw, hh), Math.min(hw, hh) * .82); return { fill: p };
    case "blob": {
      const n = 7, pts = Array.from({ length: n }, (_, i) => { const ang = i / n * TAU, r = .72 + rand() * .28; return [Math.cos(ang) * hw * r, Math.sin(ang) * hh * r]; });
      p.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2);
      for (let i = 0; i < n; i++) { const [x, y] = pts[i], [nx, ny] = pts[(i + 1) % n]; p.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2); }
      return { fill: p };
    }
    case "ring": oval(p, 0, 0, hw * .9, hh * .9, 0, 0, TAU); return { stroke: p };
    case "diamond": p.moveTo(0, -hh); p.lineTo(hw, 0); p.lineTo(0, hh); p.lineTo(-hw, 0); p.closePath(); return { fill: p };
    case "hexagon": for (let i = 0; i < 6; i++) { const ang = i / 6 * TAU; i ? p.lineTo(Math.cos(ang) * hw, Math.sin(ang) * hh) : p.moveTo(hw, 0); } p.closePath(); return { fill: p };
    case "triangle": p.moveTo(0, -hh); p.lineTo(hw, hh); p.lineTo(-hw, hh); p.closePath(); return { fill: p };
    case "crescent": {
      oval(p, 0, 0, hw, hh, 0, 0, TAU);
      oval(a, hw * .38, -hh * .12, hw * .84, hh * .84, 0, 0, TAU);
      return { fill: p, accent: a };
    }
    case "cloud":
      for (const [x, y, r] of [[-.45, .2, .38], [-.1, -.15, .5], [.35, .05, .42], [.05, .3, .4]]) oval(p, x * w, y * h, r * w * .8, r * h * 1.1, 0, 0, TAU);
      return { fill: p };
    case "line": p.moveTo(-hw, 0); p.lineTo(hw, 0); return { stroke: p };
    case "wave": for (let x = -hw; x <= hw; x += 3) x === -hw ? p.moveTo(x, 0) : p.lineTo(x, Math.sin((x + hw) / w * TAU * 3) * hh * .8); return { stroke: p };
    case "zigzag": for (let i = 0, x = -hw; x <= hw + .1; x += w / 12, i++) i ? p.lineTo(x, i % 2 ? -hh * .8 : hh * .8) : p.moveTo(x, hh * .8); return { stroke: p };
    case "dots": { const r = Math.min(hh, w / 20), n = Math.max(2, Math.floor(w / (r * 3))); for (let i = 0; i < n; i++) oval(p, -hw + r + i * (w - r * 2) / (n - 1), 0, r, r, 0, 0, TAU); return { fill: p }; }
    case "divider": {
      p.moveTo(-hw, 0); p.lineTo(-hh * 1.6, 0); p.moveTo(hh * 1.6, 0); p.lineTo(hw, 0);
      a.moveTo(0, -hh); a.lineTo(hh * .9, 0); a.lineTo(0, hh); a.lineTo(-hh * .9, 0); a.closePath();
      oval(a, -hh * 1.25, 0, hh * .18, hh * .18, 0, 0, TAU); oval(a, hh * 1.25, 0, hh * .18, hh * .18, 0, 0, TAU);
      return { stroke: p, accent: a };
    }
    case "swirl":
    case "flourish": {
      for (const s of [-1, 1]) {
        p.moveTo(0, 0);
        p.bezierCurveTo(s * hw * .25, -hh * .9, s * hw * .6, hh * .9, s * hw * .78, 0);
        p.bezierCurveTo(s * hw * .86, -hh * .5, s * hw * .98, -hh * .2, s * hw * .92, hh * .25);
        p.bezierCurveTo(s * hw * .86, hh * .55, s * hw * .7, hh * .1, s * hw * .8, -hh * .05);
        if (o.shape === "flourish") { p.moveTo(s * hw * .3, hh * .1); p.bezierCurveTo(s * hw * .4, hh * .7, s * hw * .55, -hh * .2, s * hw * .5, -hh * .55); }
      }
      oval(a, 0, 0, Math.min(hh, hw) * .14, Math.min(hh, hw) * .14, 0, 0, TAU);
      return { stroke: p, accent: a };
    }
    case "laurel": {
      const rx = hw * .82, ry = hh * .82, leaf = Math.min(hw, hh) * .13;
      for (const s of [-1, 1]) {
        const start = Math.PI / 2 + s * .25, end = Math.PI / 2 + s * Math.PI * .88;
        p.moveTo(Math.cos(start) * rx, Math.sin(start) * ry);
        for (let i = 1; i <= 24; i++) { const t = start + (end - start) * i / 24; p.lineTo(Math.cos(t) * rx, Math.sin(t) * ry); }
        for (let i = 0; i < 10; i++) {
          const t = start + (end - start) * (i + .5) / 10, x = Math.cos(t) * rx, y = Math.sin(t) * ry;
          const tangent = Math.atan2(Math.cos(t) * ry, -Math.sin(t) * rx) * s;
          for (const side of [-1, 1]) {
            const ang = tangent + side * .55 + (s < 0 ? Math.PI : 0);
            oval(a, x + Math.cos(ang) * leaf * .9, y + Math.sin(ang) * leaf * .9, leaf, leaf * .38, ang, 0, TAU);
          }
        }
      }
      return { stroke: p, accent: a };
    }
    case "rosette": {
      const n = 10, r = Math.min(hw, hh);
      for (let i = 0; i < n; i++) { const ang = i / n * TAU; oval(p, Math.cos(ang) * r * .5, Math.sin(ang) * r * .5, r * .5, r * .22, ang, 0, TAU); }
      oval(a, 0, 0, r * .3, r * .3, 0, 0, TAU);
      return { fill: p, accent: a };
    }
    case "sunburst": { const n = 24, r = Math.hypot(hw, hh); for (let i = 0; i < n; i++) { p.moveTo(0, 0); p.arc(0, 0, r, i / n * TAU, (i + .45) / n * TAU); p.closePath(); } return { fill: p }; }
    case "corner": {
      p.moveTo(-hw, hh); p.lineTo(-hw, -hh); p.lineTo(hw, -hh);
      a.moveTo(-hw * .7, hh * .6); a.bezierCurveTo(-hw * .7, -hh * .4, -hw * .4, -hh * .7, hw * .6, -hh * .7);
      a.moveTo(-hw * .7, -hh * .2); a.bezierCurveTo(-hw * .35, -hh * .25, -hw * .25, -hh * .4, -hw * .2, -hh * .7);
      return { stroke: p, accentStroke: a };
    }
    case "banner": {
      const t = h * .32;
      p.moveTo(-hw * .78, -hh * .5); p.quadraticCurveTo(0, -hh * .75, hw * .78, -hh * .5); p.lineTo(hw * .78, hh * .2); p.quadraticCurveTo(0, -hh * .05, -hw * .78, hh * .2); p.closePath();
      a.moveTo(-hw * .78, -hh * .2); a.lineTo(-hw, -hh * .2 + t * .2); a.lineTo(-hw * .88, hh * .1 + t * .4); a.lineTo(-hw, hh * .5 + t * .2); a.lineTo(-hw * .7, hh * .5); a.lineTo(-hw * .7, hh * .1); a.closePath();
      a.moveTo(hw * .78, -hh * .2); a.lineTo(hw, -hh * .2 + t * .2); a.lineTo(hw * .88, hh * .1 + t * .4); a.lineTo(hw, hh * .5 + t * .2); a.lineTo(hw * .7, hh * .5); a.lineTo(hw * .7, hh * .1); a.closePath();
      return { fill: p, accent: a };
    }
    case "frame-arch": { const q = paperPath("arch", 0, w, h), r = new Path2D(); r.addPath(q, new DOMMatrix([1, 0, 0, 1, -hw, -hh])); const inner = new Path2D(); inner.addPath(paperPath("arch", 8, w, h), new DOMMatrix([1, 0, 0, 1, -hw, -hh])); return { stroke: r, accentStroke: inner }; }
    case "frame-oval": oval(p, 0, 0, hw, hh, 0, 0, TAU); oval(a, 0, 0, hw - 7, hh - 7, 0, 0, TAU); return { stroke: p, accentStroke: a };
    case "frame-double": p.rect(-hw, -hh, w, h); a.rect(-hw + 7, -hh + 7, w - 14, h - 14); return { stroke: p, accentStroke: a };
    case "frame-scallop": { const q = new Path2D(); q.addPath(paperPath("scalloped", 0, w, h), new DOMMatrix([1, 0, 0, 1, -hw, -hh])); return { stroke: q }; }
    case "checker": {
      const s = Math.max(6, Math.min(h / 2, w / 4));
      for (let y = -hh, r = 0; y < hh - .1; y += s, r++) for (let x = -hw, k = 0; x < hw - .1; x += s, k++) ((k + r) % 2 ? a : p).rect(x, y, Math.min(s, hw - x), Math.min(s, hh - y));
      return { fill: p, accent: a };
    }
    case "stripes": { const s = Math.max(6, w / 10); for (let x = -hw, k = 0; x < hw - .1; x += s, k++) (k % 2 ? a : p).rect(x, -hh, Math.min(s, hw - x), h); return { fill: p, accent: a }; }
    case "confetti":
      for (let i = 0; i < 46; i++) {
        const x = (rand() - .5) * w, y = (rand() - .5) * h, s = 3 + rand() * 6, target = rand() > .5 ? p : a;
        if (rand() > .5) oval(target, x, y, s * .6, s * .6, 0, 0, TAU);
        else { const ang = rand() * Math.PI; target.moveTo(x + Math.cos(ang) * s, y + Math.sin(ang) * s); target.lineTo(x + Math.cos(ang + .4) * s, y + Math.sin(ang + .4) * s); target.lineTo(x - Math.cos(ang) * s, y - Math.sin(ang) * s); target.lineTo(x - Math.cos(ang + .4) * s, y - Math.sin(ang + .4) * s); target.closePath(); }
      }
      return { fill: p, accent: a };
    case "halftone": { const step = Math.max(6, Math.min(w, h) / 12); for (let y = -hh + step / 2; y < hh; y += step) for (let x = -hw + step / 2; x < hw; x += step) { const r = step * .48 * (1 - Math.hypot(x / hw, y / hh) / 1.2); if (r > .4) oval(p, x, y, r, r, 0, 0, TAU); } return { fill: p }; }
    case "window": {
      const bar = Math.min(34, h * .14);
      p.rect(-hw, -hh, w, bar);
      a.rect(-hw, -hh + bar, w, h - bar);
      const box = new Path2D(); box.rect(-hw, -hh, w, h); box.moveTo(-hw, -hh + bar); box.lineTo(hw, -hh + bar);
      const s = bar * .5;
      for (let i = 0; i < 3; i++) box.rect(hw - (i + 1) * (s + 6), -hh + (bar - s) / 2, s, s);
      return { fill: p, accent: a, stroke: box };
    }
    case "bubble":
      p.roundRect(-hw, -hh, w, h * .8, Math.min(30, h * .2));
      p.moveTo(-hw * .3, hh * .55); p.lineTo(-hw * .45, hh); p.lineTo(-hw * .05, hh * .55); p.closePath();
      return { fill: p };
    case "tag":
      p.moveTo(-hw, -hh); p.lineTo(hw - h * .4, -hh); p.lineTo(hw, 0); p.lineTo(hw - h * .4, hh); p.lineTo(-hw, hh); p.closePath();
      oval(a, hw - h * .45, 0, h * .09, h * .09, 0, 0, TAU);
      return { fill: p, accent: a };
    case "ticket": { const q = new Path2D(); q.addPath(paperPath("ticket", 0, w, h), new DOMMatrix([1, 0, 0, 1, -hw, -hh])); a.moveTo(-hw + 30, 0); a.lineTo(hw - 30, 0); return { fill: q, accentStroke: a }; }
    case "polaroid": p.rect(-hw, -hh, w, h); a.rect(-hw + w * .07, -hh + w * .07, w * .86, h - w * .07 - h * .2); return { fill: p, accent: a };
    case "tape":
      for (let i = 0, y = -hh; i <= 8; i++, y += h / 8) i === 0 ? p.moveTo(-hw, y) : p.lineTo(-hw + (i % 2 ? 5 : 0), y);
      for (let i = 0, y = hh; i <= 8; i++, y -= h / 8) p.lineTo(hw - (i % 2 ? 5 : 0), y);
      p.closePath();
      for (let x = -hw + 10; x < hw - 6; x += 16) a.rect(x, -hh, 6, h);
      return { fill: p, accent: a };
    case "brush":
      for (let k = 0; k < 7; k++) {
        const off = (k - 3) / 3.5 * hh * .8;
        p.moveTo(-hw + rand() * 10, off);
        for (let x = -hw; x <= hw; x += w / 10) p.lineTo(x, off + (rand() - .5) * hh * .25);
      }
      return { stroke: p };
    case "lightning": p.moveTo(hw * .2, -hh); p.lineTo(-hw * .7, hh * .1); p.lineTo(-hw * .05, hh * .1); p.lineTo(-hw * .3, hh); p.lineTo(hw * .7, -hh * .15); p.lineTo(hw * .05, -hh * .15); p.closePath(); return { fill: p };
    case "lantern": {
      p.moveTo(-hw * .35, -hh * .62); p.lineTo(hw * .35, -hh * .62); p.lineTo(hw * .6, -hh * .35); p.lineTo(hw * .6, hh * .45); p.lineTo(hw * .3, hh * .72); p.lineTo(-hw * .3, hh * .72); p.lineTo(-hw * .6, hh * .45); p.lineTo(-hw * .6, -hh * .35); p.closePath();
      p.moveTo(-hw * .2, -hh * .62); p.lineTo(0, -hh * .85); p.lineTo(hw * .2, -hh * .62); p.closePath();
      oval(p, 0, -hh * .92, hw * .12, hh * .07, 0, 0, TAU);
      p.rect(-hw * .15, hh * .72, hw * .3, hh * .18);
      for (const x of [-.38, 0, .38]) { a.moveTo(x * hw - hw * .13, hh * .4); a.lineTo(x * hw - hw * .13, -hh * .18); a.arc(x * hw, -hh * .18, hw * .13, Math.PI, 0); a.lineTo(x * hw + hw * .13, hh * .4); a.closePath(); }
      return { fill: p, accent: a };
    }
    case "palm": {
      p.moveTo(-w * .04, hh); p.quadraticCurveTo(w * .02, 0, w * .02, -hh * .35); p.lineTo(w * .06, -hh * .35); p.quadraticCurveTo(w * .07, 0, w * .05, hh); p.closePath();
      for (let i = 0; i < 7; i++) {
        const ang = -Math.PI * .95 + i * Math.PI * .95 / 6, len = Math.min(hw, hh) * (.8 + (i % 2) * .15);
        const ex = w * .04 + Math.cos(ang) * len, ey = -hh * .38 + Math.sin(ang) * len * .7 + len * .35;
        a.moveTo(w * .04, -hh * .38);
        a.quadraticCurveTo(w * .04 + Math.cos(ang) * len * .5, -hh * .38 + Math.sin(ang) * len * .7 - len * .2, ex, ey);
        a.quadraticCurveTo(w * .04 + Math.cos(ang) * len * .55, -hh * .38 + Math.sin(ang) * len * .5, w * .04, -hh * .38);
      }
      return { fill: p, accent: a };
    }
    case "dallah": {
      p.moveTo(-hw * .45, hh); p.lineTo(hw * .3, hh); p.quadraticCurveTo(hw * .48, hh * .2, hw * .18, -hh * .05);
      p.lineTo(hw * .12, -hh * .3); p.quadraticCurveTo(hw * .3, -hh * .45, hw * .1, -hh * .6); p.lineTo(0, -hh * .85); p.lineTo(-hw * .1, -hh * .6);
      p.quadraticCurveTo(-hw * .3, -hh * .45, -hw * .14, -hh * .3); p.lineTo(-hw * .2, -hh * .05); p.quadraticCurveTo(-hw * .6, hh * .2, -hw * .45, hh); p.closePath();
      p.moveTo(-hw * .3, -hh * .05); p.quadraticCurveTo(-hw * .7, -hh * .2, -hw * .95, -hh * .62); p.lineTo(-hw * .88, -hh * .66); p.quadraticCurveTo(-hw * .6, -hh * .3, -hw * .25, -hh * .2); p.closePath();
      a.moveTo(hw * .22, -hh * .25); a.bezierCurveTo(hw * .85, -hh * .3, hw * .75, hh * .45, hw * .3, hh * .55);
      oval(a, 0, -hh * .92, hw * .07, hh * .05, 0, 0, TAU);
      return { fill: p, accentStroke: a };
    }
    case "geometric": { const r = Math.min(hw, hh) / 2.2; for (let y = -hh + r; y <= hh - r + .1; y += r * 2) for (let x = -hw + r; x <= hw - r + .1; x += r * 2) star8(p, x, y, r * .95); return { stroke: p }; }
  }
}

function drawOrnament(c: Ctx, o: OrnamentLayer) {
  const parts = ornamentPath(o);
  const lw = o.stroke || Math.max(1.5, Math.min(o.w, o.h) * .04);
  c.lineJoin = "round"; c.lineCap = "round";
  if (o.shape === "crescent" && parts.fill && parts.accent) {
    c.save(); c.clip(parts.fill);
    const cut = new Path2D(); cut.rect(-o.w, -o.h, o.w * 2, o.h * 2); cut.addPath(parts.accent);
    c.fillStyle = o.colour; c.fill(cut, "evenodd"); c.restore();
    return;
  }
  if (o.shape === "tape") c.globalAlpha *= .8;
  if (o.shape === "sunburst") { c.save(); c.beginPath(); c.ellipse(0, 0, o.w / 2, o.h / 2, 0, 0, TAU); c.clip(); }
  if (parts.fill) {
    if (o.fill) { c.fillStyle = o.colour; c.fill(parts.fill, o.shape === "star8" || o.shape === "confetti" || o.shape === "rosette" ? "nonzero" : "nonzero"); }
    if (o.stroke > 0 || !o.fill) { c.strokeStyle = o.fill ? o.colour2 : o.colour; c.lineWidth = lw; c.stroke(parts.fill); }
  }
  if (parts.accent) { c.fillStyle = o.colour2; c.fill(parts.accent); }
  if (parts.stroke) { c.strokeStyle = o.shape === "window" ? (o.stroke ? o.colour2 : "#14141a") : o.colour; c.lineWidth = lw; c.stroke(parts.stroke); }
  if (parts.accentStroke) { c.strokeStyle = o.colour2 === "#ffffff" && o.shape.startsWith("frame") ? o.colour : o.colour2; c.lineWidth = Math.max(.8, lw * .6); c.stroke(parts.accentStroke); }
  if (o.shape === "sunburst") c.restore();
}

// ---------- text ----------
type TextSource = Pick<Invitation, "facts" | "language" | "calendar"> & { guest?: MergeValues };
// The words before magic fields are filled, used to spot layers that carry a guest's name.
export function rawLayerText(layer: TextLayer, inv: TextSource) {
  const f = inv.facts;
  return !layer.field ? layer.text
    : layer.field === "date" ? (f.date ? dateLabel(f, inv.language, inv.calendar) : "")
    : layer.field === "time" ? (f.time ? timeLabel(f.time, inv.language) : "")
    : f[layer.field];
}
export function layerText(layer: TextLayer, inv: TextSource) {
  const raw = fillMerge(rawLayerText(layer, inv), inv.guest ?? fallbackGuest(inv.language));
  return layer.upper ? raw.toLocaleUpperCase() : raw;
}
function wrap(c: Ctx, text: string, width: number) {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/)) {
      const next = line ? line + " " + word : word;
      if (line && c.measureText(next).width > width) { lines.push(line); line = word; }
      else line = next;
    }
    lines.push(line);
  }
  return lines;
}
function textFont(layer: TextLayer, size: number, language: Invitation["language"], content: string) {
  const lang = arabic.test(content) ? "ar" : language === "ar" && !/[a-z]/i.test(content) ? "ar" : "en";
  return `${layer.italic ? "italic " : ""}${layer.bold ? "700 " : ""}${size}px ${fontFamily(layer.font, lang)}`;
}
function textFill(c: Ctx, layer: TextLayer, top: number, bottom: number) {
  const base = layer.colour, second = layer.colour2 ?? shade(base, .45);
  if (layer.effect === "foil") {
    const g = c.createLinearGradient(0, top, 0, bottom);
    [[0, shade(base, -.35)], [.35, shade(base, .55)], [.5, base], [.65, shade(base, .7)], [1, shade(base, -.3)]].forEach(([s, col]) => g.addColorStop(s as number, col as string));
    return g;
  }
  if (layer.effect === "chrome") {
    const g = c.createLinearGradient(0, top, 0, bottom);
    [[0, "#ffffff"], [.4, "#c3cad6"], [.5, "#4c5466"], [.53, "#f2f5fa"], [.8, "#98a1b2"], [1, "#ffffff"]].forEach(([s, col]) => g.addColorStop(s as number, col as string));
    return g;
  }
  if (layer.effect === "gradient") {
    const g = c.createLinearGradient(-layer.w / 2, 0, layer.w / 2, 0);
    g.addColorStop(0, base); g.addColorStop(1, second);
    return g;
  }
  return base;
}
function drawText(c: Ctx, layer: TextLayer, inv: TextSource) {
  const content = layerText(layer, inv);
  if (!content.trim()) return;
  const rtl = arabic.test(content);
  let size = layer.size, lines: string[] = [];
  c.direction = rtl ? "rtl" : "ltr";
  const spacing = (s: number) => { try { (c as Ctx & { letterSpacing: string }).letterSpacing = (rtl ? 0 : layer.spacing * s / layer.size) + "px"; } catch { /* older browsers */ } };
  for (let tries = 0; tries < 40; tries++) {
    c.font = textFont(layer, size, inv.language, content);
    spacing(size);
    lines = wrap(c, content, layer.w);
    const widest = Math.max(...lines.map(l => c.measureText(l).width));
    if ((lines.length * size * layer.line <= layer.h + size * .2 && widest <= layer.w * 1.02) || size <= 7) break;
    size *= .94;
  }
  const lh = size * layer.line, total = lh * lines.length;
  const align = layer.align === "center" ? "center" : (layer.align === "start") !== rtl ? "left" : "right";
  c.textAlign = align;
  c.textBaseline = "middle";
  const x = align === "center" ? 0 : align === "left" ? -layer.w / 2 : layer.w / 2;
  const top = -total / 2 + lh / 2;
  const second = layer.colour2 ?? (layer.effect === "sticker" ? "#ffffff" : shade(layer.colour, layer.effect === "extrude" || layer.effect === "retro" ? -.45 : .5));
  const curved = layer.curve !== 0 && lines.length === 1 && !rtl;
  const draw = (fn: (line: string, lx: number, ly: number) => void) => {
    if (curved) {
      const line = lines[0], width = c.measureText(line).width, sweep = Math.abs(layer.curve) / 100 * Math.PI, r = width / sweep;
      let at = -sweep / 2;
      c.save(); c.textAlign = "center";
      for (const ch of Array.from(line)) {
        const cw = c.measureText(ch).width, ang = at + (cw / width) * sweep / 2;
        const up = layer.curve > 0 ? 1 : -1;
        c.save();
        c.translate(Math.sin(ang) * r, up * (r - Math.cos(ang) * r) - up * r * (1 - Math.cos(sweep / 2)) / 2);
        c.rotate(ang * up);
        fn(ch, 0, 0);
        c.restore();
        at += (cw / width) * sweep;
      }
      c.restore();
    } else lines.forEach((line, i) => fn(line, x, top + i * lh));
  };
  const fill = textFill(c, layer, -total / 2, total / 2);
  c.save();
  switch (layer.effect) {
    case "shadow":
      c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = size * .25; c.shadowOffsetY = size * .08;
      break;
    case "glow":
      c.shadowColor = second; c.shadowBlur = size * .6;
      c.fillStyle = fill; draw((l, lx, ly) => c.fillText(l, lx, ly));
      break;
    case "neon":
      c.shadowColor = layer.colour; c.shadowBlur = size * .7; c.fillStyle = layer.colour;
      for (let i = 0; i < 3; i++) draw((l, lx, ly) => c.fillText(l, lx, ly));
      c.shadowBlur = size * .12; c.restore(); c.save();
      c.fillStyle = shade(layer.colour, .75); draw((l, lx, ly) => c.fillText(l, lx, ly));
      c.restore();
      return;
    case "outline":
      c.strokeStyle = second; c.lineWidth = Math.max(1, size * .1); c.lineJoin = "round";
      draw((l, lx, ly) => c.strokeText(l, lx, ly));
      break;
    case "sticker":
      c.shadowColor = "rgba(0,0,0,.25)"; c.shadowBlur = size * .12; c.shadowOffsetY = size * .05;
      c.strokeStyle = second; c.lineWidth = size * .32; c.lineJoin = "round";
      draw((l, lx, ly) => c.strokeText(l, lx, ly));
      c.shadowColor = "transparent";
      break;
    case "highlight":
      c.fillStyle = alpha(second, .75);
      draw((l, lx, ly) => {
        const lwid = c.measureText(l).width, left = c.textAlign === "center" ? lx - lwid / 2 : c.textAlign === "left" ? lx : lx - lwid;
        c.fillRect(left - size * .15, ly - size * .1, lwid + size * .3, size * .55);
      });
      break;
    case "extrude":
    case "retro": {
      const depth = layer.effect === "extrude" ? Math.max(2, size * .1) : size * .07;
      c.fillStyle = second;
      for (let d = layer.effect === "extrude" ? 1 : depth; d <= depth; d++) draw((l, lx, ly) => c.fillText(l, lx + d, ly + d));
      break;
    }
    case "emboss":
      c.fillStyle = shade(layer.colour, .6); draw((l, lx, ly) => c.fillText(l, lx - 1, ly - 1));
      c.fillStyle = shade(layer.colour, -.5); draw((l, lx, ly) => c.fillText(l, lx + 1, ly + 1));
      break;
    case "chrome":
      // A dark rim and a soft drop keep chrome lettering readable on light and dark paper.
      c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = size * .12; c.shadowOffsetY = size * .05;
      c.strokeStyle = layer.colour2 ?? "#1d2230"; c.lineWidth = Math.max(2, size * .14); c.lineJoin = "round";
      draw((l, lx, ly) => c.strokeText(l, lx, ly));
      c.shadowColor = "transparent";
      break;
  }
  c.fillStyle = fill;
  draw((l, lx, ly) => c.fillText(l, lx, ly));
  c.restore();
}

// ---------- photos ----------
function maskPath(mask: PhotoLayer["mask"], w: number, h: number) {
  const p = new Path2D(), hw = w / 2, hh = h / 2;
  switch (mask) {
    case "rounded": p.roundRect(-hw, -hh, w, h, Math.min(w, h) * .12); break;
    case "circle": { const r = Math.min(hw, hh); p.ellipse(0, 0, r, r, 0, 0, TAU); break; }
    case "oval": p.ellipse(0, 0, hw, hh, 0, 0, TAU); break;
    case "arch": p.moveTo(-hw, hh); p.lineTo(-hw, -hh + hw); p.arc(0, -hh + hw, hw, Math.PI, 0); p.lineTo(hw, hh); p.closePath(); break;
    case "heart": p.moveTo(0, hh * .95); p.bezierCurveTo(-hw * 1.05, hh * .15, -hw * .95, -hh * .95, 0, -hh * .45); p.bezierCurveTo(hw * .95, -hh * .95, hw * 1.05, hh * .15, 0, hh * .95); break;
    case "star": star(p, 0, 0, 5, Math.min(hw, hh), Math.min(hw, hh) * .48); break;
    case "blob": p.addPath(ornamentPath({ id: "mask", shape: "blob", w, h } as OrnamentLayer).fill!); break;
    case "stamp": p.addPath(paperPath("stamp", 0, w, h), new DOMMatrix([1, 0, 0, 1, -hw, -hh])); break;
    default: p.rect(-hw, -hh, w, h);
  }
  return p;
}
const filterCss: Record<PhotoLayer["filter"], string> = {
  none: "none", mono: "grayscale(1)", sepia: "sepia(.8)", warm: "sepia(.25) saturate(1.25) hue-rotate(-8deg)",
  cool: "saturate(.9) hue-rotate(12deg) brightness(1.03)", vintage: "sepia(.45) contrast(.9) brightness(1.05) saturate(.85)",
  fade: "contrast(.8) brightness(1.12) saturate(.75)", vivid: "saturate(1.6) contrast(1.1)", noir: "grayscale(1) contrast(1.45)",
  dream: "brightness(1.1) saturate(1.2) blur(.6px)", y2k: "saturate(1.8) contrast(1.15) hue-rotate(-15deg)", duotone: "grayscale(1) contrast(1.2)",
};
async function drawPhoto(c: Ctx, layer: PhotoLayer) {
  let img: HTMLImageElement;
  try { img = await photoImage(layer.src); } catch { return; }
  const { w, h } = layer;
  let inner = { x: -w / 2, y: -h / 2, w, h };
  if (layer.mask === "polaroid" || layer.mask === "film") {
    c.fillStyle = layer.mask === "film" ? "#16151a" : layer.frame ?? "#ffffff";
    c.save(); c.shadowColor = "rgba(0,0,0,.18)"; c.shadowBlur = 10; c.shadowOffsetY = 4; c.fillRect(-w / 2, -h / 2, w, h); c.restore();
    if (layer.mask === "film") {
      c.fillStyle = "#f4efe6";
      for (let x = -w / 2 + 6; x < w / 2 - 6; x += 16) { c.fillRect(x, -h / 2 + 4, 8, 7); c.fillRect(x, h / 2 - 11, 8, 7); }
      inner = { x: -w / 2 + 4, y: -h / 2 + 16, w: w - 8, h: h - 32 };
    } else inner = { x: -w / 2 + w * .06, y: -h / 2 + w * .06, w: w * .88, h: h - w * .06 - h * .18 };
  }
  c.save();
  const path = layer.mask === "polaroid" || layer.mask === "film" ? (() => { const p = new Path2D(); p.rect(inner.x, inner.y, inner.w, inner.h); return p; })() : maskPath(layer.mask, w, h);
  c.clip(path);
  const s = (layer.fit === "contain" ? Math.min(inner.w / img.width, inner.h / img.height) : Math.max(inner.w / img.width, inner.h / img.height)) * layer.zoom;
  const dw = img.width * s, dh = img.height * s;
  const cx = inner.x + inner.w / 2 + layer.panX * Math.max(0, dw - inner.w) / 2, cy = inner.y + inner.h / 2 + layer.panY * Math.max(0, dh - inner.h) / 2;
  c.filter = filterCss[layer.filter];
  c.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
  c.filter = "none";
  if (layer.filter === "duotone") {
    c.globalCompositeOperation = "color";
    c.fillStyle = layer.colour2 ?? "#ff4fa3";
    c.fillRect(inner.x, inner.y, inner.w, inner.h);
    c.globalCompositeOperation = "source-over";
  }
  c.restore();
  if (layer.frame && layer.mask !== "polaroid" && layer.mask !== "film") {
    c.strokeStyle = layer.frame; c.lineWidth = Math.max(3, Math.min(w, h) * .035); c.stroke(path);
  }
}

// ---------- one layer ----------
export async function drawLayer(c: Ctx, layer: Layer, inv: TextSource, local = false) {
  if (layer.hidden) return;
  c.save();
  if (!local) {
    c.translate(layer.x, layer.y);
    c.rotate(layer.rotation * Math.PI / 180);
  }
  if (layer.flip) c.scale(-1, 1);
  c.globalAlpha *= layer.opacity;
  if (layer.shadow) { c.shadowColor = "rgba(0,0,0,.28)"; c.shadowBlur = 14; c.shadowOffsetY = 6; }
  if (layer.motion.glow) { c.shadowColor = layer.kind === "text" ? layer.colour : layer.kind === "ornament" ? layer.colour : "#fff6c9"; c.shadowBlur = 16; }
  if (layer.kind === "text") drawText(c, layer, inv);
  else if (layer.kind === "ornament") drawOrnament(c, layer);
  else if (layer.kind === "photo") await drawPhoto(c, layer);
  else {
    try {
      const img = await stickerImage(layer.asset, layer.tint);
      const s = Math.min(layer.w / img.width, layer.h / img.height) * Math.max(img.width, img.height) / Math.max(img.width, img.height);
      c.drawImage(img, -img.width * s / 2, -img.height * s / 2, img.width * s, img.height * s);
    } catch { /* missing artwork is skipped */ }
  }
  c.restore();
}

export function fontsFor(scene: Scene) {
  return ["18px PlexArabic", ...fontLoads(scene.layers.flatMap(layer => layer.kind === "text" ? [layer.font] : []))];
}
export async function loadSceneFonts(scene: Scene) {
  await Promise.all(fontsFor(scene).map(font => document.fonts.load(font).catch(() => [])));
}

// Rotated bounds with room for glows, outlines and shadows.
export function layerBox(layer: Layer) {
  const pad = layer.kind === "text" ? Math.max(18, layer.size * .9) : 18 + (layer.motion.glow ? 16 : 0) + (layer.shadow ? 12 : 0);
  const r = layer.rotation * Math.PI / 180, cos = Math.abs(Math.cos(r)), sin = Math.abs(Math.sin(r));
  const w = layer.w * cos + layer.h * sin + pad * 2, h = layer.w * sin + layer.h * cos + pad * 2;
  return { x: layer.x - w / 2, y: layer.y - h / 2, w, h };
}

// ---------- motion ----------
function ease(t: number) { return t * t * t * (10 + t * (6 * t - 15)); }
function back(t: number) { const s = 1.7; return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); }
export function motionAt(m: Motion, seconds: number) {
  const out = { alpha: 1, dx: 0, dy: 0, scale: 1, sx: 1, sy: 1, rot: 0, glow: 0 };
  if (!Number.isFinite(seconds)) return out;
  const raw = Math.max(0, Math.min(1, (seconds - m.delay) / m.duration)), t = ease(raw);
  switch (m.enter) {
    case "fade": out.alpha = t; break;
    case "rise": out.alpha = t; out.dy = (1 - t) * 46; break;
    case "drop": out.alpha = Math.min(1, raw * 3); out.dy = -(1 - back(raw)) * 140; break;
    case "zoom": out.alpha = t; out.scale = .6 + .4 * t; break;
    case "pop": out.alpha = Math.min(1, raw * 4); out.scale = raw === 0 ? 0 : back(raw); break;
    case "spin": out.alpha = t; out.rot = (1 - t) * -180; out.scale = .5 + .5 * t; break;
    case "slide-start": out.alpha = t; out.dx = -(1 - t) * 160; break;
    case "slide-end": out.alpha = t; out.dx = (1 - t) * 160; break;
    case "unfold": out.alpha = Math.min(1, raw * 3); out.sy = Math.max(.001, t); break;
    case "flip": out.alpha = Math.min(1, raw * 3); out.sx = Math.max(.001, Math.abs(Math.cos((1 - t) * Math.PI / 2))); break;
  }
  if (m.enter !== "none" && seconds < m.delay) out.alpha = 0;
  const since = seconds - m.delay - (m.enter === "none" ? 0 : m.duration);
  if (m.loop !== "none" && since > 0) {
    const ph = since / m.period * TAU, s = Math.sin(ph);
    switch (m.loop) {
      case "float": out.dy += s * 6; break;
      case "pulse": out.scale *= 1 + .045 * s; break;
      case "sway": out.rot += s * 5; break;
      case "spin": out.rot += since / m.period * 360; break;
      case "twinkle": out.alpha *= .55 + .45 * (.5 + .5 * Math.cos(ph)); break;
      case "bounce": out.dy -= Math.abs(Math.sin(ph / 2)) * 12; break;
      case "shimmer": out.glow = .5 + .5 * s; break;
      case "wiggle": out.rot += Math.sin(ph * 3) * 3 * Math.max(0, Math.sin(ph / 2)); break;
    }
  }
  return out;
}

// ---------- surfaces for previews and exports ----------
export type SceneVisual = {
  surface: HTMLCanvasElement;
  box: { x: number; y: number; w: number; h: number };
  motion: Motion;
  colour: string;
  label?: string;
  // A text layer with magic fields, set as live text on guest pages instead of a picture.
  merge?: TextLayer;
};
function canvasFor(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w)); canvas.height = Math.max(1, Math.round(h));
  return canvas;
}
// htmlMerge leaves text with magic fields out of the pictures, so the guest page can set it as live text.
export async function renderScene(source: Invitation, scene: Scene, width: number, htmlMerge = false) {
  const inv = source.guest ? source : { ...source, guest: fallbackGuest(source.language, scene.guestFallback) };
  await loadSceneFonts(scene);
  const scale = width / SW, height = Math.round(SH * scale);
  const art = canvasFor(width, height);
  const a = art.getContext("2d")!;
  a.scale(scale, scale);
  await drawBackground(a, scene, inv.facts.names || "paper");
  const visuals: SceneVisual[] = [];
  let run: { canvas: HTMLCanvasElement; ctx: Ctx } | null = null;
  for (const layer of scene.layers) {
    if (layer.hidden) continue;
    if (htmlMerge && layer.kind === "text" && hasMerge(rawLayerText(layer, inv))) {
      run = null;
      visuals.push({ surface: canvasFor(1, 1), box: layerBox(layer), motion: layer.motion, colour: layer.colour2 ?? layer.colour, merge: layer });
      continue;
    }
    if (!moves(layer.motion)) {
      if (!run) {
        const canvas = canvasFor(width, height), ctx = canvas.getContext("2d")!;
        ctx.scale(scale, scale);
        run = { canvas, ctx };
        visuals.push({ surface: canvas, box: { x: 0, y: 0, w: SW, h: SH }, motion: { enter: "none", loop: "none", delay: 0, duration: 1, period: 4, glow: false }, colour: "#000000" });
      }
      await drawLayer(run.ctx, layer, inv);
      continue;
    }
    run = null;
    const box = layerBox(layer);
    const surface = canvasFor(box.w * scale, box.h * scale), ctx = surface.getContext("2d")!;
    ctx.scale(scale, scale);
    ctx.translate(box.w / 2, box.h / 2);
    ctx.rotate(layer.rotation * Math.PI / 180);
    await drawLayer(ctx, { ...layer, motion: { ...layer.motion, glow: layer.motion.glow && layer.motion.loop !== "shimmer" } }, inv, true);
    visuals.push({ surface, box, motion: layer.motion, colour: layer.kind === "text" ? layer.colour : layer.kind === "ornament" ? layer.colour : "#fff3b0" });
  }
  return { art, visuals, height };
}

export function drawVisual(ctx: Ctx, v: SceneVisual, seconds: number, w: number) {
  const k = w / SW, m = motionAt(v.motion, seconds);
  if (m.alpha <= 0.001) return;
  const cx = (v.box.x + v.box.w / 2 + m.dx) * k, cy = (v.box.y + v.box.h / 2 + m.dy) * k;
  ctx.save();
  ctx.globalAlpha = m.alpha;
  ctx.translate(cx, cy);
  if (m.rot) ctx.rotate(m.rot * Math.PI / 180);
  ctx.scale(m.scale * m.sx, m.scale * m.sy);
  if (m.glow) { ctx.shadowColor = v.colour; ctx.shadowBlur = 8 + 18 * m.glow * k; }
  ctx.drawImage(v.surface, -v.box.w * k / 2, -v.box.h * k / 2, v.box.w * k, v.box.h * k);
  ctx.restore();
}
