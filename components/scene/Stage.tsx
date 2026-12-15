"use client";
import { memo, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import type { Invitation } from "../../lib/invitation";
import { SW, SH, layerLabel, type Layer, type Scene } from "../../lib/scene";
import { drawBackground, drawLayer, layerBox, loadSceneFonts } from "../../lib/scene-draw";

type Facts = Pick<Invitation, "facts" | "language" | "calendar" | "guest">;
const handles = ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const;
type Handle = (typeof handles)[number];
type Drag = { mode: "move" | "rotate" | Handle; id: string; x: number; y: number; orig: Layer; moved: boolean };

function pad(layer: Layer) {
  return layer.kind === "text" ? Math.max(18, layer.size * .9) : 24;
}

const LayerView = memo(function LayerView({ layer, inv, scale, fontsReady }: { layer: Layer; inv: Facts; scale: number; fontsReady: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const p = pad(layer);
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let alive = true;
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    const k = scale * dpr;
    const width = Math.max(1, Math.round((layer.w + p * 2) * k)), height = Math.max(1, Math.round((layer.h + p * 2) * k));
    const off = document.createElement("canvas");
    off.width = width; off.height = height;
    const ctx = off.getContext("2d")!;
    ctx.scale(k, k);
    ctx.translate(layer.w / 2 + p, layer.h / 2 + p);
    drawLayer(ctx, { ...layer, hidden: false }, inv, true).then(() => {
      if (!alive) return;
      c.width = width; c.height = height;
      c.getContext("2d")!.drawImage(off, 0, 0);
    });
    return () => { alive = false; };
  }, [layer, inv, scale, p, fontsReady]);
  return <canvas ref={canvas} aria-hidden="true" style={{ width: (layer.w + p * 2) * scale, height: (layer.h + p * 2) * scale }} />;
});

export function Stage({ scene, inv, selected, onSelect, onCommit, onKey, grid, ar, onEditText }: {
  scene: Scene;
  inv: Facts;
  selected: string | null;
  onSelect: (id: string | null) => void;
  onCommit: (layer: Layer) => void;
  onKey: (event: KeyboardEvent) => void;
  grid: boolean;
  ar: boolean;
  onEditText: (id: string) => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLCanvasElement>(null);
  const [scale, setScale] = useState(.6);
  const [live, setLive] = useState<Layer | null>(null);
  const [guides, setGuides] = useState<{ x: number[]; y: number[] }>({ x: [], y: [] });
  const [fontsReady, setFontsReady] = useState(0);
  const drag = useRef<Drag | null>(null);
  const t = (a: string, e: string) => ar ? a : e;

  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    const fit = () => setScale(el.clientWidth / SW);
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    let alive = true;
    loadSceneFonts(scene).then(() => { if (alive) setFontsReady(n => n + 1); });
    return () => { alive = false; };
    // Only reload when the set of fonts changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene.layers.map(l => l.kind === "text" ? l.font : "").join()]);
  useEffect(() => {
    const c = paper.current;
    if (!c) return;
    let alive = true;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const off = document.createElement("canvas");
    off.width = Math.round(SW * scale * dpr); off.height = Math.round(SH * scale * dpr);
    const ctx = off.getContext("2d")!;
    ctx.scale(scale * dpr, scale * dpr);
    drawBackground(ctx, scene, inv.facts.names || "paper").then(() => {
      if (!alive) return;
      c.width = off.width; c.height = off.height;
      c.getContext("2d")!.drawImage(off, 0, 0);
    });
    return () => { alive = false; };
  }, [scene.bg, scale, inv.facts.names, scene]);

  function point(event: { clientX: number; clientY: number }) {
    const r = frame.current!.getBoundingClientRect();
    return { x: (event.clientX - r.left) / scale, y: (event.clientY - r.top) / scale };
  }
  function start(event: ReactPointerEvent, layer: Layer, mode: Drag["mode"]) {
    event.stopPropagation();
    onSelect(layer.id);
    if (layer.locked || event.button !== 0) return;
    const p = point(event);
    drag.current = { mode, id: layer.id, x: p.x, y: p.y, orig: layer, moved: false };
    frame.current!.setPointerCapture(event.pointerId);
  }
  function snapMove(next: Layer) {
    const xs: number[] = [], ys: number[] = [];
    const targetsX = [0, SW / 2, SW, ...scene.layers.filter(l => l.id !== next.id && !l.hidden).flatMap(l => [l.x - l.w / 2, l.x, l.x + l.w / 2])];
    const targetsY = [0, SH / 2, SH, ...scene.layers.filter(l => l.id !== next.id && !l.hidden).flatMap(l => [l.y - l.h / 2, l.y, l.y + l.h / 2])];
    const tol = 6 / Math.max(.4, scale);
    let best = tol, dx = 0;
    for (const edge of [-next.w / 2, 0, next.w / 2]) for (const target of targetsX) {
      const d = target - (next.x + edge);
      if (Math.abs(d) < best) { best = Math.abs(d); dx = d; xs.length = 0; xs.push(target); }
    }
    best = tol;
    let dy = 0;
    for (const edge of [-next.h / 2, 0, next.h / 2]) for (const target of targetsY) {
      const d = target - (next.y + edge);
      if (Math.abs(d) < best) { best = Math.abs(d); dy = d; ys.length = 0; ys.push(target); }
    }
    let x = next.x + dx, y = next.y + dy;
    if (grid) {
      if (!xs.length) x = Math.round(x / 10) * 10;
      if (!ys.length) y = Math.round(y / 10) * 10;
    }
    setGuides({ x: xs, y: ys });
    return { ...next, x, y };
  }
  function move(event: ReactPointerEvent) {
    const d = drag.current;
    if (!d) return;
    const p = point(event), o = d.orig;
    const dx = p.x - d.x, dy = p.y - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 2) return;
    d.moved = true;
    if (d.mode === "move") {
      setLive(snapMove({ ...o, x: o.x + dx, y: o.y + dy }));
      return;
    }
    if (d.mode === "rotate") {
      const a0 = Math.atan2(d.y - o.y, d.x - o.x), a1 = Math.atan2(p.y - o.y, p.x - o.x);
      let rotation = o.rotation + (a1 - a0) * 180 / Math.PI;
      rotation = ((rotation + 540) % 360) - 180;
      const nearest = Math.round(rotation / 15) * 15;
      if (Math.abs(nearest - rotation) < 4 && !event.shiftKey) rotation = nearest;
      setLive({ ...o, rotation: Math.round(rotation * 10) / 10 });
      return;
    }
    const r = o.rotation * Math.PI / 180, cos = Math.cos(r), sin = Math.sin(r);
    const lx = dx * cos + dy * sin, ly = -dx * sin + dy * cos;
    const hx = d.mode.includes("e") ? 1 : d.mode.includes("w") ? -1 : 0;
    const hy = d.mode.includes("s") ? 1 : d.mode.startsWith("n") ? -1 : 0;
    let w = o.w, h = o.h;
    const corner = hx !== 0 && hy !== 0;
    if (corner && !event.shiftKey) {
      const f = Math.max(.08, 1 + (lx * hx / o.w + ly * hy / o.h) / 2);
      w = Math.max(10, o.w * f); h = Math.max(10, o.h * f);
    } else {
      if (hx) w = Math.max(10, o.w + lx * hx);
      if (hy) h = Math.max(10, o.h + ly * hy);
    }
    const cxl = hx * (w - o.w) / 2, cyl = hy * (h - o.h) / 2;
    const next = { ...o, w: Math.round(w), h: Math.round(h), x: o.x + cxl * cos - cyl * sin, y: o.y + cxl * sin + cyl * cos } as Layer;
    if (next.kind === "text" && corner && !event.shiftKey && o.kind === "text") next.size = Math.max(6, Math.round(o.size * (w / o.w) * 10) / 10);
    setLive(next);
  }
  function end() {
    const d = drag.current;
    drag.current = null;
    setGuides({ x: [], y: [] });
    if (d?.moved && live) onCommit(live);
    setLive(null);
  }

  const shown = scene.layers.map(l => (live && l.id === live.id ? live : l));
  const active = shown.find(l => l.id === selected && !l.hidden);
  return (
    <div className="stage-shell" style={{ background: scene.desk }}>
      <div ref={frame} className={"stage" + (grid ? " show-grid" : "")} role="group"
        aria-label={t("الدعوة، اختاروا أي عنصر لتعديله", "Invitation canvas. Choose any element to edit it")}
        onPointerDown={() => onSelect(null)} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onKeyDown={onKey}>
        <canvas ref={paper} className="stage-paper" aria-hidden="true" />
        {shown.map(layer => {
          if (layer.hidden) return null;
          const p = pad(layer);
          return <div key={layer.id} className={"stage-layer" + (layer.id === selected ? " selected" : "") + (layer.locked ? " locked" : "")}
            role="button" tabIndex={0} aria-pressed={layer.id === selected} aria-label={layerLabel(layer, ar)}
            onFocus={() => onSelect(layer.id)} onPointerDown={event => start(event, layer, "move")}
            onDoubleClick={() => layer.kind === "text" && onEditText(layer.id)}
            style={{
              left: (layer.x - layer.w / 2 - p) * scale, top: (layer.y - layer.h / 2 - p) * scale,
              width: (layer.w + p * 2) * scale, height: (layer.h + p * 2) * scale,
              transform: `rotate(${layer.rotation}deg)`, ["--pad" as string]: p * scale + "px",
            }}>
            <span className="hit" />
            <LayerView layer={layer} inv={inv} scale={scale} fontsReady={fontsReady} />
          </div>;
        })}
        {active && !active.locked && <div className="selection" aria-hidden="true" style={{
          left: (active.x - active.w / 2) * scale, top: (active.y - active.h / 2) * scale,
          width: active.w * scale, height: active.h * scale, transform: `rotate(${active.rotation}deg)`,
        }}>
          {handles.map(h => <span key={h} className={"handle " + h} onPointerDown={event => start(event, active, h)} />)}
          <span className="rotate-handle" onPointerDown={event => start(event, active, "rotate")} />
        </div>}
        {guides.x.map(x => <span key={"x" + x} className="guide v" style={{ left: x * scale }} />)}
        {guides.y.map(y => <span key={"y" + y} className="guide h" style={{ top: y * scale }} />)}
      </div>
    </div>
  );
}
export { layerBox };
