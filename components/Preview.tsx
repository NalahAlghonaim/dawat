"use client";
import { useEffect, useRef, useState } from "react";
import {
  dateLabel,
  timeLabel,
  videoSeconds,
  type Draft,
  type Invitation,
} from "../lib/invitation";
import { guestPage } from "../lib/export";
import { guestSoundtrack, soundtrackBuffer } from "../lib/sound";
import {
  makeLayers,
  drawFrame,
  revealSeconds,
  HEIGHT,
  WIDTH,
  type Layers,
} from "../lib/render";
import { LoadingVeil } from "./LoadingVeil";
import { Icon } from "./Icon";
export function Preview({
  draft,
  title,
  onReview,
  editing = false,
  onChange,
  libraryOpen,
  onPalette,
  loading,
  progress,
}: {
  draft: Draft;
  title: string;
  onReview: () => void;
  editing?: boolean;
  onChange?: (invitation: Invitation) => void;
  libraryOpen: boolean;
  onPalette: () => void;
  loading: string | null;
  progress?: number;
}) {
  const drag = useRef<{ id: string; x: number; y: number; clientX: number; clientY: number; surface: HTMLCanvasElement } | null>(null);
  const [selectedElement, setSelectedElement] = useState("");
  const [dragPosition, setDragPosition] = useState<{ id: string; x: number; y: number } | null>(null);
  const ref = useRef<HTMLCanvasElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const [layers, setLayers] = useState<Layers | null>(null),
    [playing, setPlaying] = useState(false),
    [error, setError] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [retry, setRetry] = useState(0);
  const [dialogError, setDialogError] = useState(false);
  const [full, setFull] = useState("");
  const [guest, setGuest] = useState("");
  const [dialogLoading, setDialogLoading] = useState(false);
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
    setRendering(false);
    const showRendering = setTimeout(() => setRendering(true), 180);
    const deadline = setTimeout(() => {
      live = false;
      setError(true);
      setRendering(false);
    }, 18000);
    makeLayers(inv)
      .then(value => { if (live) setLayers(value); })
      .catch(() => { if (live) setError(true); })
      .finally(() => {
        clearTimeout(showRendering);
        clearTimeout(deadline);
        if (live) setRendering(false);
      });
    return () => {
      live = false;
      clearTimeout(showRendering);
      clearTimeout(deadline);
    };
  }, [inv, retry]);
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
    const deadline = setTimeout(() => {
      if (run === playback.current) {
        stop();
        setAudioError(true);
      }
    }, 20000);
    try {
      if (draft.soundtrack && draft.soundtrack.kind !== "silent") {
        const ctx = new AudioContext();
        audio.current = ctx;
        await ctx.resume();
        if (run !== playback.current) return;
        const buffer = await soundtrackBuffer(draft.soundtrack, duration);
        if (run !== playback.current) return;
        if (!buffer) throw Error("audio");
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
    } finally {
      clearTimeout(deadline);
    }
  }
  useEffect(() => {
    if (!dialogLoading) return;
    const deadline = setTimeout(() => {
      setDialogLoading(false);
      setDialogError(true);
    }, 15000);
    return () => clearTimeout(deadline);
  }, [dialogLoading]);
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
      held = reduced || (!layers!.foreground && !layers!.artifacts?.length && sec >= revealSeconds);
      if (sec < duration) frame = requestAnimationFrame(tick);
      else stop();
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [layers, playing, duration]);
  const loadingLabel = loading ?? (preparing
    ? t("نجهّز الصوت…", "Preparing the soundtrack…")
    : rendering && !error ? t("نجهّز المعاينة…", "Rendering your preview…") : null);
  const visibleArtifacts = (inv.artifacts ?? []).slice(0, 5 - (inv.artwork ? 1 : 0) - (inv.foreground ? 1 : 0)).filter(item => !item.hidden && item.opacity > 0 && (item.kind !== "image" || item.image));
  function selectElement(id: string) {
    setSelectedElement(id);
    window.dispatchEvent(new CustomEvent("dawat-select-layer", { detail: { id } }));
  }
  function paintDrag(id: string, x: number, y: number) {
    const index = visibleArtifacts.findIndex(item => item.id === id), current = drag.current;
    if (!current || !layers?.artifacts?.[index] || !ref.current) return;
    const item = visibleArtifacts[index], source = layers.artifacts[index].surface;
    const context = current.surface.getContext("2d")!;
    context.clearRect(0, 0, current.surface.width, current.surface.height);
    context.drawImage(source, (x - item.x) * source.width / 540, (y - item.y) * source.height / 960);
    drawFrame(ref.current, { ...layers, artifacts: layers.artifacts.map((layer, i) => i === index ? { ...layer, surface: current.surface } : layer) });
  }
  const desc = [
    inv.facts.title,
    inv.facts.names,
    inv.facts.wording,
    dateLabel(inv.facts, inv.language, inv.calendar),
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
            disabled={!!loadingLabel}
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
            disabled={!layers || !!loadingLabel}
            title={t("تكبير المعاينة", "Enlarge preview")}
            aria-label={t("تكبير المعاينة", "Enlarge preview")}
            onClick={() => {
              setGuest("");
              setDialogError(false);
              setDialogLoading(true);
              setFull(ref.current!.toDataURL());
              dialog.current?.showModal();
            }}
          >
            <Icon name="expand" size={17} />
          </button>
        </div>
      </div>
      <div className="desk" aria-busy={!!loadingLabel}>
        <div className="envelope" aria-hidden="true" />
        <div className={"card-mat" + (inv.design.paperShape && inv.design.paperShape !== "rectangle" ? " shaped-paper" : "")}>
          <canvas
            width={WIDTH}
            height={HEIGHT}
            ref={ref}
            aria-label={desc}
            role="img"
          />
          {editing && !playing && !loadingLabel && <div className="preview-layer-handles">
            {visibleArtifacts.map(item => <button key={item.id} type="button" className={"preview-layer-handle" + (selectedElement === item.id ? " selected" : "")}
              aria-label={t("تحريك ", "Move ") + item.label + t(". استخدموا الأسهم للتحريك.", ". Use arrow keys to move.")} aria-disabled={Boolean(item.locked)}
              style={{ touchAction: item.locked ? "pan-y" : "none", left: ((dragPosition?.id === item.id ? dragPosition.x : item.x) / 540 * 100) + "%", top: ((dragPosition?.id === item.id ? dragPosition.y : item.y) / 960 * 100) + "%", width: item.width / 540 * 100 + "%", height: item.height / 960 * 100 + "%", transform: "translate(-50%, -50%) rotate(" + item.rotation + "deg)" }}
              onFocus={() => selectElement(item.id)}
              onKeyDown={event => {
                if (item.locked || !onChange || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
                event.preventDefault(); const step = event.shiftKey ? 10 : 2;
                const x = Math.max(0, Math.min(540, item.x + (event.key === "ArrowRight" ? step : event.key === "ArrowLeft" ? -step : 0)));
                const y = Math.max(0, Math.min(960, item.y + (event.key === "ArrowDown" ? step : event.key === "ArrowUp" ? -step : 0)));
                onChange({ ...inv, artifacts: inv.artifacts?.map(layer => layer.id === item.id ? { ...layer, x, y } : layer) });
              }}
              onPointerDown={event => {
                selectElement(item.id);
                if (item.locked || !layers || !ref.current || !onChange || event.button !== 0) return;
                event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId);
                const surface = document.createElement("canvas"); surface.width = ref.current.width; surface.height = ref.current.height;
                drag.current = { id: item.id, x: item.x, y: item.y, clientX: event.clientX, clientY: event.clientY, surface };
              }}
              onPointerMove={event => {
                const current = drag.current;
                if (!current || current.id !== item.id || !ref.current) return;
                const rect = ref.current.getBoundingClientRect();
                const x = Math.max(0, Math.min(540, current.x + (event.clientX - current.clientX) * 540 / rect.width));
                const y = Math.max(0, Math.min(960, current.y + (event.clientY - current.clientY) * 960 / rect.height));
                setDragPosition({ id: item.id, x, y }); paintDrag(item.id, x, y);
              }}
              onPointerUp={event => {
                const current = drag.current;
                if (!current || current.id !== item.id || !ref.current) return;
                const rect = ref.current.getBoundingClientRect();
                const x = Math.max(0, Math.min(540, current.x + (event.clientX - current.clientX) * 540 / rect.width));
                const y = Math.max(0, Math.min(960, current.y + (event.clientY - current.clientY) * 960 / rect.height));
                drag.current = null; setDragPosition(null);
                if (x !== item.x || y !== item.y) onChange?.({ ...inv, artifacts: inv.artifacts?.map(layer => layer.id === item.id ? { ...layer, x, y } : layer) });
              }}
              onPointerCancel={() => { drag.current = null; setDragPosition(null); if (layers && ref.current) drawFrame(ref.current, layers); }}
            ><span aria-hidden="true">✥</span></button>)}
          </div>}
        </div>
        {error && (
          <p role="alert">
            {t("المعاينة ما فتحت.", "Preview could not load.")}{" "}
            <button type="button" onClick={() => setRetry(value => value + 1)}>{t("إعادة المحاولة", "Retry")}</button>
          </p>
        )}
      </div>
      <div className="preview-foot">
        <div>
          <b key={title}>{title}</b>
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
            disabled={!layers || !!loadingLabel}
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
            disabled={!layers || !!loadingLabel}
            onClick={async () => {
              if (!layers) return;
              setFull("");
              setDialogLoading(true);
              setDialogError(false);
              dialog.current?.showModal();
              try {
                const html = await guestPage(inv, layers, undefined, 0.93, await guestSoundtrack(draft.soundtrack, draft.videoSeconds)).text();
                if (dialog.current?.open) setGuest(html);
              } catch {
                setDialogLoading(false);
                setDialogError(true);
              }
            }}
          >
            {t("معاينة صفحة الضيف", "Preview guest page")}
          </button>
        ) : (
          <button disabled={!!loadingLabel} onClick={onReview}>
            <Icon name="pen" size={16} />
            {t("تعديل النص", "Edit text")}
          </button>
        )}
      </div>
      {loadingLabel && <LoadingVeil label={loadingLabel} language={draft.ui} progress={progress} />}
      {audioError && (
        <p role="alert">
          {t(
            "الصوت ما اشتغل. جرّبوا تختارون الملف مرة ثانية.",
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
          setDialogLoading(false);
          setDialogError(false);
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
        <div className="preview-dialog-content">
        {full && <img src={full} alt={desc} onLoad={() => setDialogLoading(false)} onError={() => { setDialogLoading(false); setDialogError(true); }} />}
        {guest && (
          <iframe
            className="guest-preview"
            title={t("صفحة الضيف", "Guest page")}
            sandbox="allow-scripts allow-downloads allow-popups allow-popups-to-escape-sandbox"
            srcDoc={guest}
            onLoad={() => setDialogLoading(false)}
          />
        )}
        {dialogError && <p role="alert">{t("المعاينة ما فتحت. سكّروها وجرّبوا مرة ثانية.", "This preview could not open. Close it and try again.")}</p>}
        {dialogLoading && <LoadingVeil label={t("نفتح المعاينة…", "Opening your preview…")} language={draft.ui} />}
        </div>
      </dialog>
    </section>
  );
}
