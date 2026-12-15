import {
  dateLabel,
  timeLabel,
  validDate,
  videoSeconds,
  type Invitation,
  type Soundtrack,
} from "./invitation";
import { eventInstant } from "./event-time";
import { guestStyle, guestScript } from "./guest-style";
import { fallbackGuest, fillMerge, mergeMarkup, type MergeValues } from "./merge";
import { fontFaceCss, fontFamily } from "./fonts";
import { rawLayerText, type SceneVisual } from "./scene-draw";
import type { TextLayer } from "./scene";
import { guestSoundtrack, soundtrackBuffer } from "./sound";
import {
  drawFrame,
  makeLayers,
  revealSeconds,
  HEIGHT,
  poster,
  SECONDS,
  WIDTH,
  type Layers,
} from "./render";
export function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
export function png(layers: Layers): Promise<Blob> {
  return new Promise((resolve, reject) =>
    poster(layers).toBlob(
      (b) => (b ? resolve(b) : reject(Error("PNG"))),
      "image/png",
    ),
  );
}
export async function mp4(
  layers: Layers,
  progress: (p: number) => void,
  requestedSeconds = SECONDS,
  sound?: Soundtrack,
) {
  const {
    Output,
    BufferTarget,
    Mp4OutputFormat,
    CanvasSource,
    canEncodeVideo,
    AudioBufferSource,
    canEncodeAudio,
  } = await import("mediabunny");
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const opts = { width: WIDTH, height: HEIGHT, bitrate: 4_000_000 };
  const codec = (await canEncodeVideo("avc", opts))
    ? "avc"
    : (await canEncodeVideo("vp9", opts))
      ? "vp9"
      : null;
  if (!codec) throw Error("codec");
  const target = new BufferTarget();
  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: "in-memory" }),
    target,
  });
  const source = new CanvasSource(canvas, { codec, bitrate: opts.bitrate });
  const fps = 30;
  const duration = videoSeconds(requestedSeconds);
  output.addVideoTrack(source, { frameRate: fps });
  const buffer = await soundtrackBuffer(sound, duration);
  let audio: InstanceType<typeof AudioBufferSource> | undefined;
  if (buffer) {
    const config = {
      numberOfChannels: buffer.numberOfChannels,
      sampleRate: buffer.sampleRate,
      bitrate: 128000,
    };
    const codec = (await canEncodeAudio("aac", config))
      ? "aac"
      : (await canEncodeAudio("opus", config))
        ? "opus"
        : null;
    if (!codec) throw Error("audio-codec");
    audio = new AudioBufferSource({ codec, bitrate: config.bitrate });
    output.addAudioTrack(audio);
  }
  try {
    await output.start();
    if (audio && buffer) {
      await audio.add(buffer);
      audio.close();
    }
    for (let i = 0; i < duration * fps; i++) {
      if (layers.foreground || layers.artifacts?.length || i <= Math.ceil(revealSeconds * fps))
        drawFrame(canvas, layers, i / fps);
      const context = canvas.getContext("2d")!;
      context.globalCompositeOperation = "destination-over";
      context.fillStyle = layers.envelope ?? "#eee8de";
      context.fillRect(0, 0, WIDTH, HEIGHT);
      context.globalCompositeOperation = "source-over";
      await source.add(i / fps, 1 / fps);
      if (i % 8 === 0) {
        progress(Math.round((i * 100) / (duration * fps)));
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    source.close();
    await output.finalize();
    return new Blob([target.buffer!], { type: "video/mp4" });
  } catch (error) {
    if (output.state === "started") await output.cancel();
    throw error;
  }
}
function isDark(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16 & 255) * 299 + (n >> 8 & 255) * 587 + (n & 255) * 114) / 1000 < 140;
}
function escape(s: string) {
  return s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
}
function calendar(inv: Invitation) {
  const f = inv.facts;
  const stamp = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z/, "Z");
  const quote = (s: string) =>
    s
      .replace(/\\/g, "\\\\")
      .replace(/[\r\n]+/g, "\\n")
      .replace(/[,;]/g, "\\$&");
  const content = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Dawat//Invitations//EN",
    "BEGIN:VEVENT",
    "UID:" + crypto.randomUUID() + "@dawat.local",
    "DTSTAMP:" + stamp(new Date()),
    "DTSTART:" + stamp(eventInstant(inv)!),
    "SUMMARY:" + quote(f.title + " · " + f.names),
    "LOCATION:" + quote(f.venue),
    "DESCRIPTION:" + quote(f.wording),
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return content.join("\r\n") + "\r\n";
}
export async function hostedGuestPage(inv: Invitation, rsvpUrl: string, sound?: Soundtrack, duration = 20) {
  const audio = await guestSoundtrack(sound, duration);
  for (const width of [WIDTH, 810, 540]) {
    const layers = await makeLayers(inv, width, true);
    const page = guestPage(inv, layers, rsvpUrl, width === WIDTH ? 0.9 : 0.8, audio, true);
    if (page.size <= 3_000_000) return page.text();
  }
  throw Error("page-size");
}

const pct = (n: number, of: number) => Math.round(n / of * 100000) / 1000 + "%";
const cq = (n: number) => "calc(" + Math.round(n * 1000) / 1000 + "*100cqw/540)";

// A text layer with magic fields, as live text the server fills with each guest's name.
function mergeLayerHtml(v: SceneVisual, layer: TextLayer, inv: Invitation, fallback: MergeValues) {
  const second = layer.colour2 ?? (layer.effect === "sticker" ? "#ffffff" : layer.colour);
  const effect: Record<string, string> = {
    shadow: "text-shadow:0 " + cq(layer.size * .08) + " " + cq(layer.size * .25) + " rgba(0,0,0,.35)",
    glow: "text-shadow:0 0 .3em " + second,
    neon: "text-shadow:0 0 .06em #fff,0 0 .25em " + second + ",0 0 .6em " + second,
    outline: "color:transparent;-webkit-text-stroke:.035em " + layer.colour,
    sticker: "-webkit-text-stroke:.2em " + second + ";paint-order:stroke fill",
    extrude: "text-shadow:.03em .03em 0 " + second + ",.06em .06em 0 " + second + ",.09em .09em 0 " + second,
    retro: "text-shadow:.05em .05em 0 " + second + ",.1em .1em 0 " + second,
    emboss: "text-shadow:-.02em -.02em 0 rgba(255,255,255,.6),.03em .03em 0 rgba(0,0,0,.25)",
    highlight: "background:" + second + ";padding:0 .15em;-webkit-box-decoration-break:clone;box-decoration-break:clone",
    chrome: "background:linear-gradient(180deg,#fff," + layer.colour + " 48%," + second + " 52%,#fff);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-stroke:.02em " + (layer.colour2 ?? "#1d2230"),
    foil: "background:linear-gradient(100deg," + layer.colour + "," + second + "," + layer.colour + ");-webkit-background-clip:text;background-clip:text;color:transparent",
    gradient: "background:linear-gradient(90deg," + layer.colour + "," + second + ");-webkit-background-clip:text;background-clip:text;color:transparent",
  };
  const box = "left:" + pct(layer.x - layer.w / 2, 540) + ";top:" + pct(layer.y - layer.h / 2, 960) + ";width:" + pct(layer.w, 540) + ";height:" + pct(layer.h, 960);
  const still = v.motion.enter === "none" && v.motion.loop === "none";
  const style = [
    "font-family:" + fontFamily(layer.font, inv.language), "font-size:" + cq(layer.size), "line-height:" + layer.line,
    "color:" + layer.colour, "text-align:" + layer.align, "opacity:" + layer.opacity,
    layer.bold ? "font-weight:700" : "", layer.italic ? "font-style:italic" : "", layer.upper ? "text-transform:uppercase" : "",
    /[\u0600-\u06ff]/.test(layer.text) ? "" : "letter-spacing:" + cq(layer.spacing),
    layer.rotation ? "transform:rotate(" + layer.rotation + "deg)" : "", effect[layer.effect] ?? "",
  ].filter(Boolean).join(";");
  return '<span class="scene-layer merge-layer" data-loop="' + v.motion.loop + '" style="' + box + ";--delay:" + (v.motion.delay + .25).toFixed(2) + "s;--dur:" + v.motion.duration.toFixed(2) + "s;--period:" + v.motion.period.toFixed(2) + "s;--glow:" + v.colour + '">' +
    '<span class="merge-text" dir="auto" data-enter="' + (still ? "none" : v.motion.enter) + '" data-glow="' + String(v.motion.glow) + '" style="' + style + '">' +
    mergeMarkup(rawLayerText(layer, { ...inv, guest: undefined }), fallback) + "</span></span>";
}

export function guestPage(inv: Invitation, layers: Layers, rsvpUrl?: string, quality = 0.93, audio = "", hosted = false) {
  const fallback = fallbackGuest(inv.language, inv.scene?.guestFallback);
  const f = inv.facts,
    ar = inv.language === "ar",
    t = (a: string, e: string) => (ar ? a : e),
    d = inv.design;
  const link = (href: string, title: string, extra = "") =>
    "<a " + extra + ' href="' + escape(href) + '">' + escape(title) + "</a>";
  const scheduled =
    validDate(f.date) && Boolean(timeLabel(f.time, inv.language));
  const ics = inv.showCalendar !== false && scheduled
    ? "data:text/calendar;charset=utf-8," + encodeURIComponent(calendar(inv))
    : "";
  const map = inv.locationUrl && /^https:\/\//i.test(inv.locationUrl)
    ? inv.locationUrl
    : "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(f.venue);
  const contact = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.rsvp)
    ? link("mailto:" + f.rsvp + "?subject=" + encodeURIComponent(f.title + " · " + f.names), t("مراسلة صاحب الدعوة", "Email the host")) : "";
  const replies = rsvpUrl
    ? '<div class="actions">' +
      link(rsvpUrl, t("تأكيد الحضور", "RSVP"), 'class="rsvp-trigger"') +
      "</div>"
    : f.rsvp
    ? '<div class="actions">' +
      [t("بحضر إن شاء الله", "I’ll be there"), t("أعتذر، ما أقدر أحضر", "Sorry, I can’t make it")]
        .map((s) =>
          link(
            "mailto:" +
              f.rsvp +
              "?subject=" +
              encodeURIComponent(f.names + " · " + s) +
              "&body=" +
              encodeURIComponent(s + "\n" + t("الاسم: ", "Name: ")),
            s,
          ),
        )
        .join("") +
      "</div><small>" +
      t(
        "ردّك يوصل لصاحب الدعوة من إيميلك.",
        "Send your reply to the host from your email app.",
      ) +
      "</small>"
    : "";
  const deskDark = layers.scene ? isDark(layers.scene.source.desk) : false;
  const sceneInk = layers.scene ? (deskDark ? "#f7f3ec" : "#221d1f") : undefined;
  const sceneAccent = layers.scene ? layers.scene.source.envelope.colour : undefined;
  const colors = [d.paper, d.ink, d.accent].map((color) =>
    /^#[0-9a-f]{6}$/i.test(color) ? color : "#776753",
  );
  const heading = mergeMarkup(f.title, fallback);
  const names = mergeMarkup(f.names, fallback);
  const label = escape([fillMerge(f.title, fallback), fillMerge(f.names, fallback)].filter(Boolean).join(" · ")) || t("دعوة", "Invitation");
  const countdown = scheduled
    ? `<p class="countdown" data-start="${escape(eventInstant(inv)!.toISOString())}"
    data-label="${t("باقي على الموعد", "Time until the day")}" data-units="${t("يوم|ساعة|دقيقة|ثانية", "d|h|min|s")}"
    data-started="${t("حان الموعد", "It’s today")}"></p>`
    : "";
  const moving = [...(layers.foreground ? [layers.foreground] : []), ...(layers.artifacts ?? [])];
  const foreground = moving.map(visual => {
    const duration = Math.max(.3, Math.min(12, visual.motion.duration ?? (visual.motion.kind === "float" ? 6 : visual.motion.kind === "pulse" ? 4.5 : 2.8)));
    const delay = Math.max(0, Math.min(10, visual.motion.delay ?? 0));
    const amount = Math.max(0, Math.min(3, visual.motion.amount ?? 1));
    return '<img class="guest-art" aria-hidden="true" alt="" src="' + visual.surface.toDataURL("image/webp", quality) +
      '" data-motion="' + visual.motion.kind + '" data-glow="' + String(visual.motion.glow) +
      '" style="--art-duration:' + duration + 's;--art-delay:' + delay + 's;--art-lift:' + (-30 * amount) + '%;--art-drift:' + (-.6 * amount) + '%;--art-opacity:' + (1 - Math.min(.4, .1 * amount)) + '">';
  }).join("");
  const sc = layers.scene;
  const liveText = sc?.visuals.filter(v => v.merge).map(v => v.merge!.font) ?? [];
  const sceneMarkup = sc ? '<img class="scene-bg" aria-hidden="true" alt="" src="' + layers.art.toDataURL("image/webp", quality) + '">' +
    sc.visuals.map(v => {
      if (v.merge) return mergeLayerHtml(v, v.merge, inv, fallback);
      const still = v.motion.enter === "none" && v.motion.loop === "none";
      const box = 'left:' + pct(v.box.x, 540) + ';top:' + pct(v.box.y, 960) + ';width:' + pct(v.box.w, 540) + ';height:' + pct(v.box.h, 960);
      return '<span class="scene-layer" aria-hidden="true" data-loop="' + v.motion.loop + '" style="' + box + ';--delay:' + (v.motion.delay + .25).toFixed(2) + 's;--dur:' + v.motion.duration.toFixed(2) + 's;--period:' + v.motion.period.toFixed(2) + 's;--glow:' + v.colour + '">' +
        '<img alt="" src="' + v.surface.toDataURL("image/webp", quality) + '" data-enter="' + (still ? "none" : v.motion.enter) + '" data-glow="' + String(v.motion.glow) + '"></span>';
    }).join("") : "";
  const sceneMoves = !!sc?.visuals.some(v => v.motion.enter !== "none" || v.motion.loop !== "none");
  const animationControl = sceneMoves || moving.some(visual => visual.motion.kind !== "still")
    ? '<button class="motion-toggle" type="button" aria-pressed="false" data-pause="' + t("إيقاف الحركة", "Pause motion") + '" data-play="' + t("تشغيل الحركة", "Play motion") + '">' + t("إيقاف الحركة", "Pause motion") + '</button>' : "";
  const sound = /^data:audio\/[a-z0-9.+-]+;base64,[a-z0-9+/=]+$/i.test(audio)
    ? '<div class="guest-music"><label for="invitation-music">' + t("موسيقى الدعوة", "Invitation music") + '</label><audio id="invitation-music" controls preload="none" src="' + audio + '"></audio></div>' : "";
  const markup = `<!doctype html>
<html lang="${inv.language}" dir="${ar ? "rtl" : "ltr"}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer"><title>${label}</title>
<style>:root{--paper:${sc ? sc.source.bg.colour : colors[0]};--ink:${sceneInk ?? colors[1]};--accent:${sceneAccent ?? colors[2]};--envelope:${sc ? sc.source.envelope.colour : /^#[a-f0-9]{6}$/i.test(d.envelopeColour ?? "") ? d.envelopeColour : colors[2]}${sc ? ";--scene-desk:" + sc.source.desk + ";--scene-panel:" + (deskDark ? "color-mix(in srgb," + sc.source.desk + " 88%,white)" : "color-mix(in srgb," + sc.source.desk + " 55%,white)") + ";--liner:" + sc.source.envelope.liner + ";--seal:" + sc.source.envelope.sealColour : ""}}${guestStyle}${liveText.length ? fontFaceCss(liveText, inv.language) : ""}</style></head>
<body data-opening="${sc ? sc.source.opening : inv.opening ?? (d.presentation === "stationery" ? "envelope" : "reveal")}" data-motif="${d.motif}"${sc ? ' data-scene="1" data-envelope="' + sc.source.envelope.style + '" data-seal="' + sc.source.envelope.seal + '" data-desk-tone="' + (deskDark ? "dark" : "light") + '"' : ""}><main>
<details class="letter"><summary>
<span class="mail" aria-hidden="true"><span class="paper-slot"><span class="note">${heading}</span></span><span class="lid"></span>${sc ? '<span class="door"></span>' : ""}${sc ? (sc.source.envelope.seal !== "none" ? '<span class="seal" data-letters="' + escape(sc.source.envelope.monogram) + '"></span>' : "") : d.showSeal ? '<span class="seal"></span>' : ""}</span>
<span class="names">${names}</span>${hosted ? '<span class="addressee">' + t("إلى ", "For ") + '<span class="merge-field" data-field="addressee"></span></span>' : ""}
<span class="label open-label">${t("افتحوا الدعوة", "Open the invitation")}</span>
<span class="label close-label">${t("إغلاق الظرف", "Close envelope")}</span>
</summary><div class="spread" tabindex="-1">${animationControl}<div class="poster-wrap"><img class="poster" width="1080" height="1920" alt="${label}"
 src="${poster(layers, sc ? true : moving.length === 0).toDataURL("image/webp", quality)}">${sc ? sceneMarkup : foreground}</div><section class="copy">
${heading ? '<p class="eyebrow">' + heading + "</p>" : ""}${names ? "<h1>" + names + "</h1>" : ""}${f.wording ? '<p class="wording">' + mergeMarkup(f.wording, fallback) + "</p>" : ""}
${f.date || f.time || f.venue ? '<dl class="facts">' +
  (f.date ? '<div><dt>' + t("اليوم", "When") + '</dt><dd class="event-date">' + escape(dateLabel(f, inv.language, inv.calendar)) + "</dd></div>" : "") +
  (f.time ? '<div><dt>' + t("الساعة", "Time") + "</dt><dd>" + escape(timeLabel(f.time, inv.language)) + "</dd></div>" : "") +
  (f.venue ? '<div><dt>' + t("المكان", "Where") + "</dt><dd>" + escape(f.venue) + "</dd></div>" : "") + "</dl>" : ""}${countdown}
<div class="actions">${ics ? link(ics, t("إضافة للتقويم", "Add to calendar"), 'download="invitation.ics"') : ""}
${inv.showLocation !== false && (f.venue || inv.locationUrl) ? link(map, t("فتح الخريطة", "Open map"), 'rel="noreferrer" target="_blank"') : ""}${contact}</div>${replies}${sound}
</section></div></details></main><script>${guestScript}</script></body></html>`;
  return new Blob([markup], { type: "text/html;charset=utf-8" });
}
