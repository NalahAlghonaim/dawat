"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Draft, Invitation } from "../../lib/invitation";
import { SW, SH, layerLabel, moves, newId, type Layer, type Scene, type TextLayer } from "../../lib/scene";
import { templateScene, blankScene } from "../../lib/scene-templates";
import { drawFrame, makeLayers, type Layers } from "../../lib/render";
import { guestPage } from "../../lib/export";
import { fallbackGuest, sampleGuest } from "../../lib/merge";
import { Stage } from "./Stage";
import { Inspector } from "./Inspector";
import { DetailsPanel, ElementsPanel, EnvelopePanel, LayersPanel, PaperPanel, PhotosPanel, TemplatesPanel, TextPanel } from "./Panels";
import { Icon, type IconName } from "../Icon";

type Tab = "ai" | "templates" | "elements" | "text" | "photos" | "paper" | "envelope" | "music" | "details" | "layers";

function useEscape(onClose: () => void) {
  useEffect(() => {
    const key = (event: globalThis.KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
}
function Player({ inv, onClose, t }: { inv: Invitation; onClose: () => void; t: (a: string, e: string) => string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEscape(onClose);
  useEffect(() => {
    let frame = 0, alive = true, layers: Layers | null = null;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    makeLayers(inv, Math.round(Math.min(2, devicePixelRatio || 1) * 405)).then(l => {
      if (!alive || !canvas.current) return;
      layers = l;
      canvas.current.width = l.art.width; canvas.current.height = l.art.height;
      const begin = performance.now();
      const tick = (now: number) => {
        if (!alive || !layers || !canvas.current) return;
        drawFrame(canvas.current, layers, reduced ? Number.POSITIVE_INFINITY : (now - begin) / 1000);
        if (!reduced) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });
    return () => { alive = false; cancelAnimationFrame(frame); };
  }, [inv]);
  return <div className="ed-player" role="dialog" aria-modal="true" aria-label={t("معاينة الحركة", "Motion preview")}>
    <canvas ref={canvas} />
    <button type="button" autoFocus onClick={onClose}><Icon name="close" size={16} />{t("إغلاق", "Close")}</button>
  </div>;
}

function GuestPreview({ inv, onClose, t }: { inv: Invitation; onClose: () => void; t: (a: string, e: string) => string }) {
  const [html, setHtml] = useState("");
  useEscape(onClose);
  useEffect(() => {
    let alive = true;
    makeLayers(inv, 810).then(layers => guestPage(inv, layers, undefined, .85).text()).then(h => { if (alive) setHtml(h); });
    return () => { alive = false; };
  }, [inv]);
  return <div className="ed-guest" role="dialog" aria-modal="true" aria-label={t("الدعوة مثل ما يشوفها الضيف", "The invitation as guests see it")}>
    <div className="phone">{html ? <iframe title={t("معاينة الضيف", "Guest preview")} srcDoc={html} sandbox="allow-scripts" /> : <p>{t("نجهّز المعاينة…", "Preparing the preview…")}</p>}</div>
    <button type="button" autoFocus onClick={onClose}><Icon name="close" size={16} />{t("إغلاق", "Close")}</button>
  </div>;
}

export function SceneEditor({ draft, ui, onInvitation, ai, music, exporter, aiTab, startTab, loading }: {
  draft: Draft;
  ui: "ar" | "en";
  onInvitation: (inv: Invitation) => void;
  ai: ReactNode;
  music: ReactNode;
  exporter: ReactNode;
  aiTab?: number;
  startTab?: string;
  loading?: string | null;
}) {
  const ar = ui === "ar", t = useCallback((a: string, e: string) => ar ? a : e, [ar]);
  const inv = draft.invitation;
  const scene = inv.scene!;
  const [tab, setTab] = useState<Tab>((startTab as Tab) ?? (draft.sample ? "templates" : "elements"));
  useEffect(() => { if (startTab) setTab(startTab as Tab); }, [startTab]);
  const [selected, setSelected] = useState<string | null>(null);
  const [grid, setGrid] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [guest, setGuest] = useState(false);
  const [focusText, setFocusText] = useState(false);
  const [namePreview, setNamePreview] = useState<"sample" | "none">("sample");
  const [announce, setAnnounce] = useState("");
  const past = useRef<Scene[]>([]), future = useRef<Scene[]>([]), lastPush = useRef(0);
  useEffect(() => { if (aiTab) setTab("ai"); }, [aiTab]);

  const commit = useCallback((next: Scene, coalesce = false) => {
    const now = Date.now();
    if (!coalesce || now - lastPush.current > 700) {
      past.current = [...past.current.slice(-59), scene];
      future.current = [];
    }
    lastPush.current = now;
    onInvitation({ ...inv, scene: next });
  }, [inv, onInvitation, scene]);
  function undo() {
    const prev = past.current.pop();
    if (!prev) return;
    future.current.push(scene);
    onInvitation({ ...inv, scene: prev });
    setAnnounce(t("تراجعنا", "Undone"));
  }
  function redo() {
    const next = future.current.pop();
    if (!next) return;
    past.current.push(scene);
    onInvitation({ ...inv, scene: next });
    setAnnounce(t("رجعنا التعديل", "Redone"));
  }
  const layer = scene.layers.find(l => l.id === selected) ?? null;
  const patchLayer = (id: string, patch: Partial<Layer>, coalesce = true) =>
    commit({ ...scene, layers: scene.layers.map(l => l.id === id ? { ...l, ...patch } as Layer : l) }, coalesce);
  function add(l: Layer) {
    commit({ ...scene, layers: [...scene.layers, l] });
    setSelected(l.id);
    setAnnounce(t("أضفنا ", "Added ") + layerLabel(l, ar));
  }
  function action(kind: "duplicate" | "delete" | "forward" | "backward" | "front" | "back", id = selected) {
    if (!id) return;
    const i = scene.layers.findIndex(l => l.id === id);
    if (i < 0) return;
    const layers = [...scene.layers];
    if (kind === "delete") {
      layers.splice(i, 1);
      setSelected(null);
      setAnnounce(t("انحذف", "Deleted"));
    } else if (kind === "duplicate") {
      const copy = { ...layers[i], id: newId(), x: layers[i].x + 16, y: layers[i].y + 16 } as Layer;
      if (copy.kind === "text" && copy.field) { (copy as TextLayer).text = ""; }
      layers.splice(i + 1, 0, copy);
      setSelected(copy.id);
    } else {
      const j = kind === "front" ? layers.length - 1 : kind === "back" ? 0 : Math.max(0, Math.min(layers.length - 1, i + (kind === "forward" ? 1 : -1)));
      const [l] = layers.splice(i, 1);
      layers.splice(j, 0, l);
    }
    commit({ ...scene, layers });
  }
  function onKey(event: KeyboardEvent) {
    const target = event.target as HTMLElement;
    if (/input|textarea|select/i.test(target.tagName)) return;
    const mod = event.metaKey || event.ctrlKey;
    if (mod && event.key.toLowerCase() === "z") { event.preventDefault(); if (event.shiftKey) redo(); else undo(); return; }
    if (mod && event.key.toLowerCase() === "y") { event.preventDefault(); redo(); return; }
    if (!layer) return;
    if (mod && event.key.toLowerCase() === "d") { event.preventDefault(); action("duplicate"); return; }
    if (event.key === "Delete" || event.key === "Backspace") { event.preventDefault(); action("delete"); return; }
    if (event.key === "Escape") { setSelected(null); return; }
    if (event.key === "]") { action("forward"); return; }
    if (event.key === "[") { action("backward"); return; }
    if (event.key === "Enter" && layer.kind === "text") { event.preventDefault(); setFocusText(true); return; }
    const step = event.shiftKey ? 10 : 1;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const d = moves[event.key];
    if (d && !layer.locked) {
      event.preventDefault();
      if (event.altKey) patchLayer(layer.id, { w: Math.max(6, layer.w + d[0]), h: Math.max(6, layer.h + d[1]) });
      else patchLayer(layer.id, { x: layer.x + d[0], y: layer.y + d[1] });
    }
  }
  useEffect(() => {
    function global(event: globalThis.KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (/input|textarea|select/i.test(target.tagName) || target.isContentEditable) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo(); else undo();
      }
    }
    window.addEventListener("keydown", global);
    return () => window.removeEventListener("keydown", global);
  });

  const guestNames = useMemo(() => namePreview === "sample" ? sampleGuest(inv.language) : fallbackGuest(inv.language, scene.guestFallback), [namePreview, inv.language, scene.guestFallback]);
  const factsInv = useMemo(() => ({ facts: inv.facts, language: inv.language, calendar: inv.calendar, guest: guestNames }), [inv.facts, inv.language, inv.calendar, guestNames]);
  const previewInv = useMemo(() => ({ ...inv, guest: guestNames }), [inv, guestNames]);
  const tabs: [Tab, IconName, string][] = [
    ["ai", "pen", t("صمّموا لي", "Design for me")],
    ["templates", "grid", t("قوالب", "Templates")],
    ["elements", "shapes", t("عناصر", "Elements")],
    ["text", "text", t("نص", "Text")],
    ["photos", "photo", t("صور", "Photos")],
    ["paper", "paper", t("الورق", "Paper")],
    ["envelope", "envelope", t("الظرف", "Opening")],
    ["music", "music", t("موسيقى", "Music")],
    ["details", "info", t("التفاصيل", "Details")],
    ["layers", "layers", t("الطبقات", "Layers")],
  ];
  const label = (l: Layer) => layerLabel(l, ar);
  const animated = scene.layers.some(l => moves(l.motion));
  return <div className="scene-editor">
    <nav className="ed-rail" aria-label={t("أدوات التصميم", "Design tools")}>
      {tabs.map(([id, icon, name]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>
        <Icon name={icon} size={20} /><span>{name}</span>
      </button>)}
    </nav>
    <section className="ed-panel" aria-label={tabs.find(x => x[0] === tab)?.[2]}>
      <h2>{tabs.find(x => x[0] === tab)?.[2]}</h2>
      {tab === "ai" ? ai
        : tab === "templates" ? <TemplatesPanel t={t} ar={ar} inv={inv} onPick={key => { const next = templateScene(key); if (next) { commit(next); setSelected(null); setAnnounce(t("طبّقنا القالب", "Template applied")); } }} onBlank={() => { commit(blankScene()); setSelected(null); }} />
        : tab === "elements" ? <ElementsPanel t={t} ar={ar} scene={scene} onAdd={add} />
        : tab === "text" ? <TextPanel t={t} ar={ar} scene={scene} onAdd={add} selectedText={layer?.kind === "text" ? layer : null} onStyle={patch => layer && patchLayer(layer.id, patch, false)}
          onScene={next => commit(next, true)} namePreview={namePreview} setNamePreview={setNamePreview} />
        : tab === "photos" ? <PhotosPanel t={t} scene={scene} onAdd={add} onScene={commit} references={draft.references.map(r => r.image)} />
        : tab === "paper" ? <PaperPanel t={t} ar={ar} scene={scene} onScene={next => commit(next, true)} />
        : tab === "envelope" ? <EnvelopePanel t={t} ar={ar} scene={scene} onScene={next => commit(next, true)} onPreview={() => setGuest(true)} />
        : tab === "music" ? music
        : tab === "details" ? <DetailsPanel t={t} inv={inv} onInvitation={onInvitation} />
        : <LayersPanel t={t} ar={ar} scene={scene} selected={selected} onSelect={setSelected} onScene={commit} label={label} />}
    </section>
    <div className="ed-canvas">
      <div className="ed-toolbar" role="toolbar" aria-label={t("أدوات", "Tools")}>
        <button type="button" onClick={undo} disabled={!past.current.length} aria-label={t("تراجع", "Undo")} title={t("تراجع", "Undo") + " (Ctrl Z)"}><Icon name="undo" size={17} /></button>
        <button type="button" onClick={redo} disabled={!future.current.length} aria-label={t("إعادة", "Redo")} title={t("إعادة", "Redo")}><Icon name="redo" size={17} /></button>
        <button type="button" aria-pressed={grid} onClick={() => setGrid(g => !g)} aria-label={t("شبكة ومغناطيس", "Grid snapping")} title={t("شبكة ومغناطيس", "Grid snapping")}><Icon name="magnet" size={17} /><span>{t("شبكة", "Grid")}</span></button>
        <span className="spacer" />
        {animated && <button type="button" onClick={() => setPlaying(true)} aria-label={t("شغّلوا الحركة", "Play motion")}><Icon name="play" size={15} /><span>{t("شغّلوا الحركة", "Play motion")}</span></button>}
        <button type="button" onClick={() => setGuest(true)} aria-label={t("معاينة الضيف", "Guest view")}><Icon name="eye" size={17} /><span>{t("معاينة الضيف", "Guest view")}</span></button>
      </div>
      <Stage scene={scene} inv={factsInv} selected={selected} onSelect={setSelected} grid={grid} ar={ar}
        onCommit={l => patchLayer(l.id, l, false)} onKey={onKey}
        onEditText={id => { setSelected(id); setFocusText(true); }} />
      {loading && <div className="ed-loading" role="status"><span className="spinner" aria-hidden="true" />{loading}</div>}
      <p className="sr" aria-live="polite">{announce}</p>
      <p className="ed-hint">{t("اسحبوا للتحريك، الزوايا للتكبير، الدائرة للتدوير. الأسهم تحرك بدقة، و Delete يحذف.", "Drag to move, corners to resize, the round handle to rotate. Arrow keys nudge, Delete removes.")}</p>
    </div>
    <aside className="ed-inspector" aria-label={t("التعديل", "Edit")}>
      {layer ? <Inspector t={t} ar={ar} layer={layer} inv={inv} label={label(layer)}
        onPatch={(patch, record) => patchLayer(layer.id, patch, record !== true)} onFacts={facts => onInvitation({ ...inv, facts })}
        onAction={kind => action(kind)} focusText={focusText} onFocused={() => setFocusText(false)} />
        : <div className="inspector empty">
          <h3>{t("اختاروا أي شي في الدعوة", "Select anything on the card")}</h3>
          <p>{t("أو أضيفوا عناصر ونصوص من القائمة. كل شي يتحرك ويتلون ويتحرك بحركة.", "Or add elements and text from the menu. Everything can move, recolour and animate.")}</p>
        </div>}
      {exporter}
    </aside>
    {playing && createPortal(<Player inv={previewInv} t={t} onClose={() => setPlaying(false)} />, document.body)}
    {guest && createPortal(<GuestPreview inv={previewInv} t={t} onClose={() => setGuest(false)} />, document.body)}
  </div>;
}
export { SW, SH };
