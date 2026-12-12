"use client";
import { useEffect, useRef, useState } from "react";
import {
  dateLabel,
  timeLabel,
  videoSeconds,
  type Draft,
} from "../lib/invitation";
import { guestPage } from "../lib/export";
import { soundtrackBuffer } from "../lib/sound";
import {
  makeLayers,
  drawFrame,
  revealSeconds,
  HEIGHT,
  WIDTH,
  type Layers,
} from "../lib/render";
import { Icon } from "./Icon";
export function Preview({
  draft,
  title,
  onReview,
  libraryOpen,
  onPalette,
}: {
  draft: Draft;
  title: string;
  onReview: () => void;
  libraryOpen: boolean;
  onPalette: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const [layers, setLayers] = useState<Layers | null>(null),
    [playing, setPlaying] = useState(false),
    [error, setError] = useState(false);
  const [full, setFull] = useState("");
  const [guest, setGuest] = useState("");
  const [audioError, setAudioError] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const playback = useRef(0);
  const started = useRef(0);
  const duration = videoSeconds(draft.videoSeconds);
  const ar = draft.ui === "ar",
    inv = draft.invitation,
    t = (a: string, e: string) => (ar ? a : e);
  useEffect(() => {
    let live = true;
    setPlaying(false);
    setLayers(null);
    setError(false);
    makeLayers(inv)
      .then((value) => {
        if (live) setLayers(value);
      })
      .catch(() => {
        if (live) setError(true);
      });
    return () => {
      live = false;
    };
  }, [inv]);
  useEffect(() => {
    setPlaying(false);
    setPreparing(false);
    setAudioError(false);
    return () => {
      playback.current++;
      if (audio.current) void audio.current.close();
      audio.current = null;
    };
  }, [inv, duration, draft.soundtrack, draft.format, libraryOpen]);
  function stop() {
    playback.current++;
    if (audio.current) void audio.current.close();
    audio.current = null;
    setPlaying(false);
    setPreparing(false);
  }
  async function play() {
    const run = ++playback.current;
    setAudioError(false);
    setPreparing(true);
    try {
      if (draft.soundtrack && draft.soundtrack.kind !== "silent") {
        const ctx = new AudioContext();
        audio.current = ctx;
        await ctx.resume();
        const buffer = await soundtrackBuffer(draft.soundtrack, duration);
        if (run !== playback.current || !buffer) return;
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start();
      }
      if (run !== playback.current) return;
      started.current = performance.now();
      setPreparing(false);
      setPlaying(true);
    } catch {
      if (run !== playback.current) return;
      stop();
      setAudioError(true);
    }
  }
  useEffect(() => {
    const canvas = ref.current;
    if (!layers || !canvas) return;
    let frame = 0;
    if (!playing) {
      drawFrame(canvas, layers);
      return;
    }
    const start = started.current;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let held = false;
    function tick(now: number) {
      const sec = (now - start) / 1000;
      if (!held) drawFrame(canvas!, layers!, reduced ? revealSeconds : sec);
      held = reduced || sec >= revealSeconds;
      if (sec < duration) frame = requestAnimationFrame(tick);
      else stop();
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [layers, playing, duration]);
  const desc = [
    inv.facts.title,
    inv.facts.names,
    inv.facts.wording,
    dateLabel(inv.facts, inv.language),
    timeLabel(inv.facts.time, inv.language),
    inv.facts.venue,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <section
      className="preview"
      aria-label={t("معاينة الدعوة", "Invitation preview")}
    >
      <div className="preview-head">
        <span>
          <i className="live-dot" />
          {t("معاينة الدعوة", "Invitation preview")}
        </span>
        <div className="preview-tools">
          <button
            type="button"
            className="quick-palette"
            onClick={onPalette}
            aria-label={t("تعديل ألوان الدعوة", "Edit invitation colours")}
          >
            {[inv.design.paper, inv.design.ink, inv.design.accent].map(
              (colour, i) => (
                <i key={i} style={{ backgroundColor: colour }} />
              ),
            )}
            <span>{t("الألوان", "Colours")}</span>
          </button>
          <button
            className="icon-button"
            disabled={!layers}
            title={t("تكبير المعاينة", "Enlarge preview")}
            aria-label={t("تكبير المعاينة", "Enlarge preview")}
            onClick={() => {
              setGuest("");
              setFull(ref.current!.toDataURL());
              dialog.current?.showModal();
            }}
          >
            <Icon name="expand" size={17} />
          </button>
        </div>
      </div>
      <div className="desk">
        <div className="envelope" aria-hidden="true" />
        <div className="card-mat">
          <canvas
            width={WIDTH}
            height={HEIGHT}
            ref={ref}
            aria-label={desc}
            role="img"
          />
        </div>
        {error && (
          <p role="alert">
            {t("تعذّر تحميل المعاينة.", "Preview could not load.")}
          </p>
        )}
      </div>
      <div className="preview-foot">
        <div>
          <b>{title}</b>
          <span>
            {draft.sample
              ? t(
                  "نموذج بأسماء وتفاصيل افتراضية",
                  "Sample with fictional event details",
                )
              : t("مسودة الدعوة", "Invitation draft")}
          </span>
        </div>
        {draft.format === "video" ? (
          <button
            disabled={!layers}
            onClick={() => (playing || preparing ? stop() : void play())}
          >
            <Icon name="play" size={16} />
            {playing || preparing
              ? t("إيقاف", "Stop")
              : t("تشغيل", "Play")} ·{" "}
            {duration.toLocaleString(ar ? "ar-SA-u-nu-arab" : "en")}
            {t("ث", "s")}
          </button>
        ) : draft.format === "web" ? (
          <button
            disabled={!layers}
            onClick={async () => {
              if (!layers) return;
              setFull("");
              setGuest(await guestPage(inv, layers).text());
              dialog.current?.showModal();
            }}
          >
            {t("معاينة صفحة الضيف", "Preview guest page")}
          </button>
        ) : (
          <button onClick={onReview}>
            <Icon name="pen" size={16} />
            {t("تعديل النص", "Edit text")}
          </button>
        )}
      </div>
      {audioError && (
        <p role="alert">
          {t(
            "تعذّر تشغيل الصوت. جرّبي اختيار الملف مجددًا.",
            "Audio preview failed. Try choosing the file again.",
          )}
        </p>
      )}
      <dialog
        ref={dialog}
        aria-label={t("معاينة الدعوة", "Invitation preview")}
        onClose={() => {
          setGuest("");
          setFull("");
        }}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <button
          className="dialog-close"
          onClick={() => dialog.current?.close()}
        >
          {t("إغلاق", "Close")}
        </button>
        {full && <img src={full} alt={desc} />}
        {guest && (
          <iframe
            className="guest-preview"
            title={t("صفحة الضيف", "Guest page")}
            sandbox="allow-scripts allow-downloads allow-popups allow-popups-to-escape-sandbox"
            srcDoc={guest}
          />
        )}
      </dialog>
    </section>
  );
}
