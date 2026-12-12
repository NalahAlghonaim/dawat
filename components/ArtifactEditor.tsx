"use client";
import { useState } from "react";
import type { Invitation, Language, Motif } from "../lib/invitation";
import { motifs } from "../lib/invitation";
import { editableComposition } from "../lib/composition";
import { editableArtifacts, type VisualArtifact } from "../lib/artifacts";

export function ArtifactEditor({ invitation, language, change }: {
  invitation: Invitation; language: Language; change: (invitation: Invitation) => void;
}) {
  const ar = language === "ar";
  const motifNames: Record<Motif, string> = {
    garden: ar ? "نخيل نجد" : "Najd palms",
    jasmine: ar ? "فل" : "Jasmine",
    chandelier: ar ? "ثريّا" : "Chandelier",
    arch: ar ? "قوس" : "Arch",
    weave: ar ? "نسيج" : "Weave",
    petals: ar ? "بتلات" : "Petals",
    plain: ar ? "خط فاصل" : "Fine rule",
    ribbon: ar ? "شريط" : "Ribbon",
    scholar: ar ? "تخرّج" : "Graduation",
  };
  const artifacts = editableArtifacts(invitation);
  const [selected, setSelected] = useState("");
  const artifact = artifacts.find(item => item.id === selected) ?? artifacts[0];
  const limit = 5 - (invitation.artwork ? 1 : 0) - (invitation.foreground ? 1 : 0);
  function changeLayers(artifacts: VisualArtifact[]) {
    change({ ...invitation, artifacts, design: {
      ...invitation.design, composition: { ...editableComposition(invitation.design), useMotif: false },
    } });
  }
  function edit(patch: Partial<VisualArtifact>) {
    if (!artifact || artifact.locked) return;
    changeLayers(artifacts.map(item => item.id === artifact.id ? { ...item, ...patch } : item));
  }
  function reorder(direction: number) {
    if (!artifact || artifact.locked) return;
    const index = artifacts.indexOf(artifact);
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= artifacts.length) return;
    const next = [...artifacts];
    [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
    changeLayers(next);
  }
  function add() {
    if (artifacts.length >= limit) return;
    const item: VisualArtifact = {
      id: crypto.randomUUID(), label: ar ? "زخرفة جديدة" : "New ornament", kind: "motif",
      motif: "jasmine", path: "", prompt: "", x: 270, y: 790, width: 360, height: 220,
      rotation: 0, opacity: 1, colour: invitation.design.accent, motion: "still",
    };
    changeLayers([...artifacts, item]);
    setSelected(item.id);
  }
  function slider(key: "x" | "y" | "width" | "height" | "rotation" | "opacity", label: string, min: number, max: number, step = 1) {
    if (!artifact) return null;
    return <label>{label}<output>{key === "opacity" ? Math.round(artifact[key] * 100) + "%" : Math.round(artifact[key])}</output>
      <input type="range" min={min} max={max} step={step} value={artifact[key]} onChange={event => edit({ [key]: event.target.valueAsNumber })} />
    </label>;
  }
  const transform = invitation.artworkTransform ?? { x: 270, y: 480, scale: 1, rotation: 0, opacity: 1 };
  return <section className="artifact-editor">
    <h3>{ar ? "طبقات التصميم" : "Design layers"}</h3>
    <p>{ar ? "حتى خمس طبقات بصرية، مع النصوص قابلة للتعديل بشكل مستقل." : "Up to five visual layers, with text edited independently."}</p>
    {invitation.artwork && <details><summary>{ar ? "خلفية الورق" : "Paper artwork"}</summary>
      {([
        ["x", ar ? "أفقي" : "Horizontal", 0, 540, 1], ["y", ar ? "عمودي" : "Vertical", 0, 960, 1],
        ["scale", ar ? "الحجم" : "Scale", 0.25, 2, 0.05], ["rotation", ar ? "الدوران" : "Rotation", -180, 180, 1],
        ["opacity", ar ? "الشفافية" : "Opacity", 0, 1, 0.05],
      ] as const).map(([key, label, min, max, step]) => <label key={key}>{label}<input type="range" min={min} max={max} step={step} value={transform[key]}
        onChange={event => change({ ...invitation, artworkTransform: { ...transform, [key]: event.target.valueAsNumber } })} /></label>)}
      <button type="button" onClick={() => change({ ...invitation, artworkTransform: undefined })}>{ar ? "استعادة موضع الخلفية" : "Reset paper artwork"}</button>
    </details>}
    <div className="artifact-list" role="group" aria-label={ar ? "اختيار طبقة" : "Select a layer"}>
      {artifacts.map(item => <button type="button" key={item.id} aria-pressed={artifact?.id === item.id} onClick={() => setSelected(item.id)}>{item.label}{item.hidden ? (ar ? " · مخفية" : " · hidden") : ""}</button>)}
    </div>
    <button type="button" disabled={artifacts.length >= limit} onClick={add}>{ar ? "إضافة زخرفة" : "Add ornament"} · {artifacts.length + (invitation.artwork ? 1 : 0) + (invitation.foreground ? 1 : 0)}/5</button>
    {artifact && <>
      <label className="check-label"><input type="checkbox" checked={Boolean(artifact.locked)} onChange={event => changeLayers(artifacts.map(item => item.id === artifact.id ? { ...item, locked: event.target.checked } : item))} />{ar ? "قفل الطبقة" : "Lock layer"}</label>
      <fieldset disabled={artifact.locked}>
        <legend>{artifact.label}</legend>
        <label>{ar ? "اسم الطبقة" : "Layer name"}<input value={artifact.label} maxLength={80} onChange={event => edit({ label: event.target.value })} /></label>
        <div className="layer-controls">
          {slider("x", ar ? "الموضع الأفقي" : "Horizontal position", 0, 540)}
          {slider("y", ar ? "الموضع العمودي" : "Vertical position", 0, 960)}
          {slider("width", ar ? "العرض" : "Width", 20, 540)}
          {slider("height", ar ? "الارتفاع" : "Height", 20, 960)}
          {slider("rotation", ar ? "الدوران" : "Rotation", -180, 180)}
          {slider("opacity", ar ? "الشفافية" : "Opacity", 0, 1, 0.05)}
        </div>
        <div className="layer-nudges" role="group" aria-label={ar ? "تحريك الطبقة" : "Nudge layer"}>
          {([[0, -5, ar ? "أعلى" : "Up"], [0, 5, ar ? "أسفل" : "Down"], [-5, 0, ar ? "يسار" : "Left"], [5, 0, ar ? "يمين" : "Right"]] as const).map(([x, y, label]) =>
            <button type="button" key={label} onClick={() => edit({ x: Math.max(0, Math.min(540, artifact.x + x)), y: Math.max(0, Math.min(960, artifact.y + y)) })}>{label}</button>)}
        </div>
        {artifact.kind !== "image" && <label>{ar ? "لون الزخرفة" : "Ornament colour"}<input type="color" value={artifact.colour} onChange={event => edit({ colour: event.target.value })} /></label>}
        {artifact.kind === "vector" && <>
          <label className="check-label"><input type="checkbox" checked={Boolean(artifact.fill)} onChange={event => edit({ fill: event.target.checked })} />{ar ? "تعبئة الشكل" : "Fill shape"}</label>
          <label>{ar ? "سماكة الخط" : "Line weight"}<input type="range" min={0} max={12} step={0.5} value={artifact.strokeWidth ?? 1.5} onChange={event => edit({ strokeWidth: event.target.valueAsNumber })} /></label>
        </>}
        {artifact.kind === "motif" && <label>{ar ? "نوع الزخرفة" : "Ornament"}<select value={artifact.motif} onChange={event => edit({ motif: event.target.value as Motif })}>{motifs.map(motif => <option key={motif} value={motif}>{motifNames[motif]}</option>)}</select></label>}
        <label>{ar ? "الحركة" : "Motion"}<select value={artifact.motion} onChange={event => edit({ motion: event.target.value as VisualArtifact["motion"] })}>
          <option value="still">{ar ? "ثابتة" : "Still"}</option><option value="descend">{ar ? "تنسدل" : "Descend"}</option>
          <option value="float">{ar ? "تتمايل" : "Float"}</option><option value="pulse">{ar ? "تنبض" : "Pulse"}</option>
        </select></label>
        <label className="check-label"><input type="checkbox" checked={!artifact.hidden} onChange={event => edit({ hidden: !event.target.checked })} />{ar ? "إظهار الطبقة" : "Show layer"}</label>
        <div className="layer-nudges">
          <button type="button" disabled={artifacts.indexOf(artifact) === 0} onClick={() => reorder(-1)}>{ar ? "للخلف" : "Send backward"}</button>
          <button type="button" disabled={artifacts.indexOf(artifact) === artifacts.length - 1} onClick={() => reorder(1)}>{ar ? "للأمام" : "Bring forward"}</button>
          <button type="button" onClick={() => changeLayers(artifacts.filter(item => item.id !== artifact.id))}>{ar ? "إزالة الطبقة" : "Remove layer"}</button>
        </div>
      </fieldset>
    </>}
  </section>;
}
