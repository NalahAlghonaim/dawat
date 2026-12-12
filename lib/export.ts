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
    const layers = await makeLayers(inv, width);
    const page = guestPage(inv, layers, rsvpUrl, width === WIDTH ? 0.9 : 0.8, audio);
    if (page.size <= 3_000_000) return page.text();
  }
  throw Error("page-size");
}

export function guestPage(inv: Invitation, layers: Layers, rsvpUrl?: string, quality = 0.93, audio = "") {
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
      link(rsvpUrl, t("سأحضر · تأكيد الحضور", "I’ll attend · RSVP"), 'class="rsvp-trigger"') +
      "</div>"
    : f.rsvp
    ? '<div class="actions">' +
      [t("سأحضر", "I’ll attend"), t("أعتذر عن الحضور", "I can’t attend")]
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
        "يُرسل الرد من بريدك إلى صاحب الدعوة.",
        "Send your reply to the host from your email app.",
      ) +
      "</small>"
    : "";
  const colors = [d.paper, d.ink, d.accent].map((color) =>
    /^#[0-9a-f]{6}$/i.test(color) ? color : "#776753",
  );
  const heading = escape(f.title);
  const names = escape(f.names);
  const countdown = scheduled
    ? `<p class="countdown" data-start="${escape(eventInstant(inv)!.toISOString())}"
    data-label="${t("باقي على الموعد", "Time to celebrate")}" data-units="${t("يوم|ساعة|دقيقة|ثانية", "d|h|min|s")}"
    data-started="${t("حلّ موعد المناسبة", "The event has begun")}"></p>`
    : "";
  const moving = [...(layers.foreground ? [layers.foreground] : []), ...(layers.artifacts ?? [])];
  const foreground = moving.map(visual =>
    '<img class="guest-art" aria-hidden="true" alt="" src="' +
      visual.surface.toDataURL("image/webp", quality) + '" data-motion="' + visual.motion.kind +
      '" data-glow="' + String(visual.motion.glow) + '">'
  ).join("");
  const sound = /^data:audio\/[a-z0-9.+-]+;base64,[a-z0-9+/=]+$/i.test(audio)
    ? '<div class="guest-music"><label for="invitation-music">' + t("موسيقى الدعوة", "Invitation music") + '</label><audio id="invitation-music" controls preload="none" src="' + audio + '"></audio></div>' : "";
  const markup = `<!doctype html>
<html lang="${inv.language}" dir="${ar ? "rtl" : "ltr"}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer"><title>${heading} · ${names}</title>
<style>:root{--paper:${colors[0]};--ink:${colors[1]};--accent:${colors[2]};--envelope:${/^#[a-f0-9]{6}$/i.test(d.envelopeColour ?? "") ? d.envelopeColour : colors[2]}}${guestStyle}</style></head>
<body data-opening="${inv.opening ?? (d.presentation === "stationery" ? "envelope" : "reveal")}" data-motif="${d.motif}"><main>
<details class="letter"><summary>
<span class="mail" aria-hidden="true"><span class="paper-slot"><span class="note">${heading}</span></span><span class="lid"></span>${d.showSeal ? '<span class="seal"></span>' : ""}</span>
<span class="names">${names}</span>
<span class="label open-label">${t("افتحوا الدعوة", "Open invitation")}</span>
<span class="label close-label">${t("إغلاق الظرف", "Close envelope")}</span>
</summary><div class="spread" tabindex="-1"><div class="poster-wrap"><img class="poster" width="1080" height="1920" alt="${heading} · ${names}"
 src="${poster(layers, moving.length === 0).toDataURL("image/webp", quality)}">${foreground}</div><section class="copy">
<p>${heading}</p>${names ? "<h1>" + names + "</h1>" : ""}<p>${escape(f.wording)}</p>
${f.date ? '<p class="event-date">' + escape(dateLabel(f, inv.language, inv.calendar)) + "</p>" : ""}
${f.time ? "<p>" + escape(timeLabel(f.time, inv.language)) + "</p>" : ""}
${f.venue ? "<p>" + escape(f.venue) + "</p>" : ""}${countdown}
<div class="actions">${ics ? link(ics, t("إضافة للتقويم", "Add to calendar"), 'download="invitation.ics"') : ""}
${inv.showLocation !== false && (f.venue || inv.locationUrl) ? link(map, t("فتح الخريطة", "Open map"), 'rel="noreferrer" target="_blank"') : ""}${contact}</div>${replies}${sound}
</section></div></details></main><script>${guestScript}</script></body></html>`;
  return new Blob([markup], { type: "text/html;charset=utf-8" });
}
