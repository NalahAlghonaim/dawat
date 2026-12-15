"use client";
import { useEffect, useRef, useState } from "react";
import type { Invitation, Language, Motif, Format } from "../lib/invitation";
import { editableComposition } from "../lib/composition";
import { editableArtifacts, type VisualArtifact } from "../lib/artifacts";
import { loadImage } from "../lib/references";
import { Icon } from "./Icon";

export function ArtifactEditor({ invitation, language, change, format }: {
  invitation: Invitation; language: Language; format: Format; change: (invitation: Invitation) => void;
}) {
  const mounted = useRef(true);
  const latest = useRef(invitation);
  useEffect(() => { latest.current = invitation; }, [invitation]);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const ar = language === "ar";
  const t = (a: string, e: string) => ar ? a : e;
  const artifacts = editableArtifacts(invitation);
  const [selected, setSelected] = useState("");
  const [message, setMessage] = useState("");
  const [reading, setReading] = useState(false);
  const upload = useRef<HTMLInputElement>(null);
  const replaceImage = useRef<string | null>(null);
  const artifact = artifacts.find(item => item.id === selected) ?? artifacts[0];
  const limit = 5 - (invitation.artwork ? 1 : 0) - (invitation.foreground ? 1 : 0);
  const count = artifacts.length + (invitation.artwork ? 1 : 0) + (invitation.foreground ? 1 : 0);
  useEffect(() => {
    function select(event: Event) { const id = (event as CustomEvent<{ id?: string }>).detail.id; if (id) setSelected(id); }
    window.addEventListener("dawat-select-layer", select);
    return () => window.removeEventListener("dawat-select-layer", select);
  }, []);
  function changeLayers(next: VisualArtifact[]) {
    change({ ...invitation, artifacts: next, design: { ...invitation.design, composition: { ...editableComposition(invitation.design), useMotif: false } } });
  }
  function edit(patch: Partial<VisualArtifact>) {
    if (!artifact || artifact.locked) return;
    changeLayers(artifacts.map(item => item.id === artifact.id ? { ...item, ...patch } : item));
  }
  function motion(patch: Partial<NonNullable<VisualArtifact["animation"]>>) {
    if (!artifact) return;
    edit({ animation: { delay: 0, duration: 4, amount: 1, ...artifact.animation, ...patch } });
  }
  function reorder(direction: number) {
    if (!artifact || artifact.locked) return;
    const index = artifacts.indexOf(artifact), target = index + direction;
    if (target < 0 || target >= artifacts.length) return;
    const next = [...artifacts]; [next[index], next[target]] = [next[target], next[index]]; changeLayers(next);
  }
  function add(motif: Motif = "jasmine") {
    if (artifacts.length >= limit) return;
    const item: VisualArtifact = { id: crypto.randomUUID(), label: t("عنصر جديد", "New element"), kind: "motif", motif, path: "", prompt: "", x: 270, y: 760, width: 300, height: 220, rotation: 0, opacity: 1, colour: invitation.design.accent, motion: "still" };
    changeLayers([...artifacts, item]); setSelected(item.id);
  }
  async function addImage(file?: File) {
    if (!file || reading || (!replaceImage.current && artifacts.length >= limit)) return;
    setReading(true); setMessage("");
    const url = URL.createObjectURL(file);
    try {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) throw Error("file");
      const source = await loadImage(url);
      if (source.width * source.height > 40e6) throw Error("size");
      const canvas = document.createElement("canvas"), scale = Math.min(1, 1024 / Math.max(source.width, source.height));
      canvas.width = Math.max(1, Math.round(source.width * scale)); canvas.height = Math.max(1, Math.round(source.height * scale));
      canvas.getContext("2d")!.drawImage(source, 0, 0, canvas.width, canvas.height);
      const width = Math.min(300, 400 * source.width / source.height), height = width * source.height / source.width;
      const item: VisualArtifact = { id: crypto.randomUUID(), label: file.name.slice(0, 80), kind: "image", motif: "plain", path: "", prompt: "", image: canvas.toDataURL("image/png"), x: 270, y: 480, width, height, rotation: 0, opacity: 1, colour: invitation.design.accent, motion: "still" };
      if (!mounted.current) return;
      const current = latest.current;
      const currentLayers = editableArtifacts(current);
      const replaceId = replaceImage.current;
      const available = 5 - (current.artwork ? 1 : 0) - (current.foreground ? 1 : 0);
      if (!replaceId && currentLayers.length >= available) return;
      const next = replaceId ? currentLayers.map(layer => layer.id === replaceId ? { ...layer, kind: "image" as const, image: item.image } : layer) : [...currentLayers, item];
      change({ ...current, artifacts: next, design: { ...current.design, composition: { ...editableComposition(current.design), useMotif: false } } });
      setSelected(replaceId ?? item.id);
    } catch { setMessage(t("اختاروا PNG أو JPG أو WebP حتى ٨ م.ب.", "Choose a PNG, JPG or WebP up to 8 MB.")); }
    finally { URL.revokeObjectURL(url); replaceImage.current = null; setReading(false); if (upload.current) upload.current.value = ""; }
  }
  const transform = invitation.artworkTransform ?? { x: 270, y: 480, scale: 1, rotation: 0, opacity: 1 };
  return <section className="element-inspector">
    <div className="element-heading"><h3>{t("طبقات دعوتك", "Your invitation layers")}</h3><span>{count}/5</span></div>
    <p className="inspector-hint">{t("اختاروا عنصر، وحرّكوه أو غيّروا حجمه وحركته.", "Choose an element to move, resize or animate it.")}</p>
    <div className="element-list" role="group" aria-label={t("اختيار عنصر", "Select element")}>
      {artifacts.map(item => <button key={item.id} type="button" aria-pressed={artifact?.id === item.id} onClick={() => setSelected(item.id)}><span className="element-thumb">{item.kind === "image" && item.image ? <img src={item.image} alt="" /> : <Icon name={item.kind === "vector" ? "pen" : "flower"} size={20} />}</span><span>{item.label}<small>{item.hidden ? t("مخفي", "Hidden") : item.locked ? t("مقفل", "Locked") : t("قابل للتعديل", "Editable")}</small></span><Icon name="check" size={16} /></button>)}
    </div>
    {!artifacts.length && <p className="inspector-hint">{t("لا توجد عناصر منفصلة بعد. أضيفوا عنصرًا، أو ولّدوا تصميمًا بطبقات.", "No separate elements yet. Add one or generate a layered design.")}</p>}
    <div className="inspector-actions"><button type="button" disabled={artifacts.length >= limit || reading} onClick={() => add()}><Icon name="flower" size={16} />{t("إضافة زخرفة", "Add ornament")}</button><button type="button" disabled={artifacts.length >= limit || reading} onClick={() => { replaceImage.current = null; upload.current?.click(); }}><Icon name="upload" size={16} />{reading ? t("نضيفها…", "Adding…") : t("رفع صورة", "Upload image")}</button></div>
    <input hidden ref={upload} type="file" accept="image/png,image/jpeg,image/webp" onChange={event => void addImage(event.target.files?.[0])} />
    {message && <p role="alert">{message}</p>}
    {artifact && <div className="selected-element">
      <div className="element-heading"><h3>{artifact.label}</h3><button type="button" className="element-lock" aria-pressed={Boolean(artifact.locked)} onClick={() => changeLayers(artifacts.map(item => item.id === artifact.id ? { ...item, locked: !item.locked } : item))}>{artifact.locked ? t("فتح القفل", "Unlock") : t("قفل", "Lock")}</button></div>
      <fieldset disabled={artifact.locked}>
        <div className="inspector-grid"><label>{t("أفقي", "Horizontal")}<input type="range" min={0} max={540} step={1} value={artifact.x} onChange={event => edit({ x: event.target.valueAsNumber })} /></label><label>{t("عمودي", "Vertical")}<input type="range" min={0} max={960} step={1} value={artifact.y} onChange={event => edit({ y: event.target.valueAsNumber })} /></label></div>
        <label>{t("الحجم", "Size")}<input type="range" min={20} max={540} value={artifact.width} onChange={event => { const width = event.target.valueAsNumber; edit({ width, height: Math.max(20, Math.min(960, artifact.height * width / artifact.width)) }); }} /></label>
        {(artifact.kind !== "image" || artifact.tint) && <label className="inline-colour">{t("اللون", "Colour")}<input type="color" value={artifact.colour} onChange={event => edit({ colour: event.target.value })} /></label>}
        {artifact.kind === "motif" && <label>{t("الزخرفة", "Ornament")}<select value={artifact.motif} onChange={event => edit({ motif: event.target.value as Motif })}>{[["jasmine", t("فل", "Jasmine")], ["petals", t("بتلات", "Petals")], ["garden", t("نخيل", "Palms")], ["chandelier", t("ثريّا", "Chandelier")], ["arch", t("قوس", "Arch")], ["weave", t("نسيج", "Weave")], ["ribbon", t("شريط", "Ribbon")], ["scholar", t("تخرّج", "Graduation")], ["plain", t("خط بسيط", "Fine rule")]].map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>}
        {format !== "image" && <details className="inspector-disclosure" open><summary>{t("حركة العنصر", "Element animation")}</summary><div className="inspector-stack"><label>{t("الحركة", "Motion")}<select value={artifact.motion} onChange={event => edit({ motion: event.target.value as VisualArtifact["motion"] })}><option value="still">{t("ثابت", "Still")}</option><option value="descend">{t("نزول ناعم", "Gentle entrance")}</option><option value="float">{t("تمايل", "Float")}</option><option value="pulse">{t("نبض خفيف", "Soft pulse")}</option></select></label>
          {artifact.motion !== "still" && <><div className="inspector-grid"><label>{t("المدة بالثواني", "Duration, seconds")}<input type="number" min={0.3} max={12} step={0.1} value={artifact.animation?.duration ?? 4} onChange={event => { const duration = event.target.valueAsNumber; if (duration >= .3 && duration <= 12) motion({ duration }); }} /></label><label>{t("التأخير بالثواني", "Delay, seconds")}<input type="number" min={0} max={10} step={0.1} value={artifact.animation?.delay ?? 0} onChange={event => { const delay = event.target.valueAsNumber; if (delay >= 0 && delay <= 10) motion({ delay }); }} /></label></div><label>{t("شدة الحركة", "Movement strength")}<input type="range" min={0} max={3} step={0.1} value={artifact.animation?.amount ?? 1} onChange={event => motion({ amount: event.target.valueAsNumber })} /></label></>}
        </div></details>}
        <details className="inspector-disclosure"><summary>{t("خيارات إضافية", "More controls")}</summary><div className="inspector-stack"><label>{t("اسم العنصر", "Element name")}<input value={artifact.label} maxLength={80} onChange={event => edit({ label: event.target.value })} /></label>
          <div className="inspector-grid"><label>{t("العرض", "Width")}<input type="number" min={20} max={540} value={artifact.width} onChange={event => { const width = event.target.valueAsNumber; if (width >= 20 && width <= 540) edit({ width }); }} /></label><label>{t("الارتفاع", "Height")}<input type="number" min={20} max={960} value={artifact.height} onChange={event => { const height = event.target.valueAsNumber; if (height >= 20 && height <= 960) edit({ height }); }} /></label></div>
          <label>{t("الدوران", "Rotation")}<input type="range" min={-180} max={180} step={1} value={artifact.rotation} onChange={event => edit({ rotation: event.target.valueAsNumber })} /></label><label>{t("الشفافية", "Opacity")}<input type="range" min={0} max={1} step={0.05} value={artifact.opacity} onChange={event => edit({ opacity: event.target.valueAsNumber })} /></label>
          {artifact.kind === "image" && <>
            <button type="button" disabled={reading} onClick={() => { replaceImage.current = artifact.id; upload.current?.click(); }}>{t("استبدال الصورة مع حفظ موضعها", "Replace image, keep its placement")}</button>
            <label className="check-label"><input type="checkbox" checked={Boolean(artifact.tint)} onChange={event => edit({ tint: event.target.checked })} />{t("إضافة لون للصورة", "Tint image")}</label>
            {artifact.tint && <label>{t("شدة اللون", "Tint strength")}<input type="range" min={0} max={1} step={.05} value={artifact.tintStrength ?? .35} onChange={event => edit({ tintStrength: event.target.valueAsNumber })} /></label>}
          </>}
          {artifact.kind === "vector" && <label className="check-label"><input type="checkbox" checked={Boolean(artifact.fill)} onChange={event => edit({ fill: event.target.checked })} />{t("تعبئة الشكل", "Fill shape")}</label>}
          <label className="check-label"><input type="checkbox" checked={!artifact.hidden} onChange={event => edit({ hidden: !event.target.checked })} />{t("إظهار العنصر", "Show element")}</label>
          <div className="inspector-actions"><button type="button" disabled={artifacts.indexOf(artifact) === 0} onClick={() => reorder(-1)}>{t("للخلف", "Backward")}</button><button type="button" disabled={artifacts.indexOf(artifact) === artifacts.length - 1} onClick={() => reorder(1)}>{t("للأمام", "Forward")}</button><button className="danger-action" type="button" onClick={() => changeLayers(artifacts.filter(item => item.id !== artifact.id))}>{t("إزالة", "Remove")}</button></div>
        </div></details>
      </fieldset>
    </div>}
    {invitation.artwork && <details className="inspector-disclosure"><summary>{t("خلفية الورق", "Paper artwork")}</summary><div className="inspector-stack">{([
      ["x", t("أفقي", "Horizontal"), 0, 540, 1], ["y", t("عمودي", "Vertical"), 0, 960, 1], ["scale", t("الحجم", "Scale"), .25, 2, .05], ["rotation", t("الدوران", "Rotation"), -180, 180, 1], ["opacity", t("الشفافية", "Opacity"), 0, 1, .05],
    ] as const).map(([key, label, min, max, step]) => <label key={key}>{label}<input type="range" min={min} max={max} step={step} value={transform[key]} onChange={event => change({ ...invitation, artworkTransform: { ...transform, [key]: event.target.valueAsNumber } })} /></label>)}<div className="inspector-actions"><button type="button" onClick={() => change({ ...invitation, artworkTransform: undefined })}>{t("استعادة الموضع", "Reset position")}</button><button type="button" onClick={() => change({ ...invitation, artwork: null, artworkMode: undefined, artworkTransform: undefined })}>{t("إزالة الخلفية", "Remove artwork")}</button></div></div></details>}
  </section>;
}
