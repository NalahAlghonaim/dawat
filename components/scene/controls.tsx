"use client";
import { useEffect, useRef, type ReactNode } from "react";

export type T = (ar: string, en: string) => string;

export function Colour({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return <label className="ctl colour-ctl">
    <span>{label}</span>
    <span className="colour-pair">
      <input type="color" value={value} onChange={e => onChange(e.target.value)} aria-label={label} />
      <input type="text" dir="ltr" value={value} maxLength={7} spellCheck={false} aria-label={label + " hex"}
        onChange={e => /^#[0-9a-f]{6}$/i.test(e.target.value) && onChange(e.target.value.toLowerCase())} />
    </span>
  </label>;
}
export function Range({ label, value, min, max, step = 1, onChange, unit = "" }: {
  label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; unit?: string;
}) {
  return <label className="ctl range-ctl">
    <span>{label}<output>{Math.round(value * 100) / 100}{unit}</output></span>
    <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} />
  </label>;
}
export function Num({ label, value, onChange, step = 1 }: { label: string; value: number; onChange: (v: number) => void; step?: number }) {
  return <label className="ctl num-ctl"><span>{label}</span>
    <input type="number" inputMode="decimal" step={step} value={Math.round(value * 10) / 10} onChange={e => Number.isFinite(e.target.valueAsNumber) && onChange(e.target.valueAsNumber)} />
  </label>;
}
export function Choice<V extends string>({ label, value, options, onChange }: {
  label: string; value: V; options: readonly (readonly [V, string])[]; onChange: (v: V) => void;
}) {
  return <label className="ctl"><span>{label}</span>
    <select value={value} onChange={e => onChange(e.target.value as V)}>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  </label>;
}
export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return <label className="toggle-ctl"><input type="checkbox" checked={value} onChange={e => onChange(e.target.checked)} /><span>{label}</span></label>;
}
export function Section({ title, children, open = true }: { title: string; children: ReactNode; open?: boolean }) {
  return <details className="ed-section" open={open}><summary>{title}</summary><div className="ed-section-body">{children}</div></details>;
}

// Draws a small preview with the same renderer the invitation uses.
export function Thumb({ draw, size = 64, ratio = 1, deps }: { draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void | Promise<void>; size?: number; ratio?: number; deps: unknown[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(size * dpr); c.height = Math.round(size * ratio * dpr);
    const ctx = c.getContext("2d")!;
    ctx.scale(dpr, dpr);
    void draw(ctx, size, size * ratio);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return <canvas ref={ref} aria-hidden="true" style={{ width: size, height: size * ratio }} />;
}

export async function readPhoto(file: File, max = 1600): Promise<string> {
  if (!/^image\/(png|jpe?g|webp|gif)$/i.test(file.type) || file.size > 15_000_000) throw Error("photo");
  const bitmap = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bitmap.width * s); c.height = Math.round(bitmap.height * s);
  c.getContext("2d")!.drawImage(bitmap, 0, 0, c.width, c.height);
  bitmap.close();
  return c.toDataURL(file.type === "image/png" ? "image/png" : "image/webp", .88);
}
