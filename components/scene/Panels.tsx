"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { fontKeys, fontLabel } from "../../lib/fonts";
import { dateLabel, type CalendarDisplay, type Invitation, type Language } from "../../lib/invitation";
import { stickerGroups, stickerLabel } from "../../lib/library-index";
import {
  SW, SH, borders, envelopeStyles, gradients, moves, newId, openings, palettes, paperShapes, recolour, sceneColours, seals, textures,
  type Layer, type OrnamentKey, type Scene, type TextField, type TextLayer,
} from "../../lib/scene";
import { drawBackground, drawLayer, stickerUrl, stickers } from "../../lib/scene-draw";
import {
  borderLabels, envelopeLabels, gradientLabels, openingLabels, ornamentGroups, sealLabels, shapeLabels, textureLabels,
} from "../../lib/scene-labels";
import { sceneTemplates } from "../../lib/scene-templates";
import { makeLayers, poster } from "../../lib/render";
import { Choice, Colour, Range, Section, Thumb, Toggle, readPhoto, type T } from "./controls";
import { Icon } from "../Icon";
import { motion, stillMotion } from "../../lib/scene";
import { defaultFallback, mergeLabels, type MergeField } from "../../lib/merge";

type Add = (layer: Layer) => void;
type SceneChange = (scene: Scene) => void;
const fieldNames: Record<TextField, [string, string]> = {
  title: ["العنوان", "Heading"], names: ["الأسماء", "Names"], wording: ["نص الدعوة", "Wording"], date: ["التاريخ", "Date"], time: ["الوقت", "Time"], venue: ["المكان", "Venue"],
};

function at(scene: Scene) {
  const n = scene.layers.length % 6;
  return { x: SW / 2 + (n - 2.5) * 14, y: SH / 2 + (n - 2.5) * 14 };
}

// ---------- templates ----------
// Finished thumbnails are kept for the visit, so the panel opens instantly the second time.
const thumbCache = new Map<string, string>();
function TemplateCard({ k, inv, label, onPick }: { k: string; inv: Invitation; label: string; onPick: () => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  const cacheKey = k + "|" + inv.language + "|" + JSON.stringify(inv.facts);
  const [src, setSrc] = useState(() => thumbCache.get(cacheKey) ?? "");
  useEffect(() => {
    const cached = thumbCache.get(cacheKey);
    if (cached) { setSrc(cached); return; }
    setSrc("");
    let alive = true;
    const template = sceneTemplates.find(t => t.key === k)!;
    const io = new IntersectionObserver(async entries => {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      const layers = await makeLayers({ ...inv, scene: template.build() }, 216);
      const url = poster(layers).toDataURL("image/webp", .8);
      thumbCache.set(cacheKey, url);
      if (alive) setSrc(url);
    }, { rootMargin: "400px" });
    if (ref.current) io.observe(ref.current);
    return () => { alive = false; io.disconnect(); };
  }, [k, inv, cacheKey]);
  return <button type="button" className="template-tile" onClick={onPick} aria-busy={!src}>
    <span ref={ref} className={"template-thumb" + (src ? "" : " is-loading")}>
      {src && <img alt="" src={src} width={108} height={192} />}
    </span>
    <span>{label}</span>
  </button>;
}
export function TemplatesPanel({ t, ar, inv, onPick, onBlank }: { t: T; ar: boolean; inv: Invitation; onPick: (key: string) => void; onBlank: () => void }) {
  const [query, setQuery] = useState("");
  const thumbInv = useMemo(() => ({ ...inv, scene: undefined }), [inv.facts, inv.language]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = sceneTemplates.filter(tp => !query || (tp.ar + " " + tp.en + " " + tp.tags).toLowerCase().includes(query.toLowerCase()));
  return <div className="panel-stack">
    <p className="panel-hint">{t("اختاروا قالب، وكل شي فيه يتعدل. نصوصكم تبقى مثل ما هي.", "Pick a starting point. Everything in it stays editable and your text is kept.")}</p>
    <input type="search" className="panel-search" placeholder={t("دوروا: ذهبي، ألفينات، تخرج…", "Search: gold, Y2K, graduation…")} value={query} onChange={e => setQuery(e.target.value)} aria-label={t("بحث في القوالب", "Search templates")} />
    <div className="template-grid">
      <button type="button" className="template-tile blank" onClick={onBlank}><span className="blank-card"><Icon name="plus" size={22} /></span><span>{t("صفحة بيضاء", "Blank card")}</span></button>
      {shown.map(tp => <TemplateCard key={tp.key} k={tp.key} inv={thumbInv} label={ar ? tp.ar : tp.en} onPick={() => onPick(tp.key)} />)}
    </div>
  </div>;
}

// ---------- elements ----------
export function ElementsPanel({ t, ar, scene, onAdd }: { t: T; ar: boolean; scene: Scene; onAdd: Add }) {
  const [group, setGroup] = useState<string>("shapes");
  const [query, setQuery] = useState("");
  const [data, setData] = useState<Awaited<ReturnType<typeof stickers>> | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { stickers().then(setData).catch(() => setFailed(true)); }, []);
  const groups = [{ key: "shapes", ar: "أشكال وزخارف", en: "Shapes & ornaments" }, ...stickerGroups.map(g => ({ key: g.key, ar: g.ar, en: g.en }))];
  const q = query.trim().toLowerCase();
  const ids = q
    ? stickerGroups.flatMap(g => (g.ids as readonly string[]).filter(id => id.includes(q.replaceAll(" ", "-")) || g.ar.includes(q) || g.en.toLowerCase().includes(q))).filter((id, i, all) => all.indexOf(id) === i).slice(0, 120)
    : (stickerGroups.find(g => g.key === group)?.ids as readonly string[] | undefined) ?? [];
  function addSticker(id: string) {
    const p = at(scene);
    onAdd({ id: newId(), kind: "sticker", asset: id, ...p, w: 110, h: 110, rotation: 0, opacity: 1, motion: motion("pop", 0) });
  }
  function addOrnament(shape: OrnamentKey) {
    const p = at(scene);
    const wide = ["line", "wave", "zigzag", "dots", "divider", "flourish", "swirl", "banner", "checker", "stripes", "tape", "brush"].includes(shape);
    const tall = ["lantern", "palm", "dallah", "frame-arch"].includes(shape);
    const big = ["window", "polaroid", "frame-oval", "frame-double", "frame-scallop", "frame-arch", "confetti", "sunburst", "laurel"].includes(shape);
    const ink = scene.layers.find((l): l is TextLayer => l.kind === "text")?.colour ?? "#2f2a26";
    const accent = scene.bg.borderColour !== scene.bg.colour ? scene.bg.borderColour : "#c9a253";
    onAdd({
      id: newId(), kind: "ornament", shape, ...p,
      w: wide ? 260 : big ? 300 : tall ? 110 : 120, h: wide ? (shape === "divider" || shape === "line" ? 16 : 40) : big ? (shape === "window" ? 260 : 340) : tall ? 190 : 120,
      rotation: 0, opacity: 1, motion: stillMotion, colour: shape.startsWith("frame") || ["divider", "flourish", "swirl", "laurel", "corner", "line"].includes(shape) ? ink : accent,
      colour2: shape === "window" || shape === "polaroid" ? "#ffffff" : ink, stroke: 0, fill: true,
    });
  }
  return <div className="panel-stack">
    <input type="search" className="panel-search" placeholder={t("دوروا: ورد، سيارة، قلب، نجمة…", "Search: rose, car, heart, star…")} value={query} onChange={e => setQuery(e.target.value)} aria-label={t("بحث في العناصر", "Search elements")} />
    {!q && <div className="chip-row" role="group" aria-label={t("الفئات", "Categories")}>
      {groups.map(g => <button key={g.key} type="button" aria-pressed={group === g.key} onClick={() => setGroup(g.key)}>{ar ? g.ar : g.en}</button>)}
    </div>}
    {!q && group === "shapes" ? ornamentGroups.map(og => <div key={og.en}>
      <h4 className="panel-sub">{ar ? og.ar : og.en}</h4>
      <div className="element-grid">
        {og.shapes.map(shape => <button key={shape} type="button" className="element-tile" onClick={() => addOrnament(shape)} aria-label={shape.replaceAll("-", " ")} title={shape.replaceAll("-", " ")}>
          <Thumb size={52} deps={[shape]} draw={(ctx, w, h) => {
            ctx.translate(w / 2, h / 2);
            const wide = ["line", "wave", "zigzag", "dots", "divider", "flourish", "swirl", "banner", "checker", "stripes", "tape", "brush"].includes(shape);
            void drawLayer(ctx, { id: "thumb" + shape, kind: "ornament", shape, x: 0, y: 0, w: wide ? 46 : 38, h: wide ? 16 : 38, rotation: 0, opacity: 1, motion: stillMotion, colour: "#3a3330", colour2: "#c9a253", stroke: shape.startsWith("frame") ? 1.4 : 0, fill: true }, { facts: { title: "", names: "", wording: "", date: "", time: "", venue: "", rsvp: "" }, language: "en" }, true);
          }} />
        </button>)}
      </div>
    </div>) : <div className="element-grid stickers">
      {failed && <p className="panel-hint">{t("ما قدرنا نحمل المكتبة. حدّثوا الصفحة.", "The library didn't load. Refresh the page.")}</p>}
      {data && ids.map(id => data[id] && <button key={id} type="button" className="element-tile" onClick={() => addSticker(id)} aria-label={stickerLabel(id)} title={stickerLabel(id)}>
        <img src={stickerUrl(data[id])} alt="" width={44} height={44} loading="lazy" />
      </button>)}
      {data && q && !ids.length && <p className="panel-hint">{t("ما لقينا شي. جرّبوا كلمة إنجليزية مثل flower.", "Nothing found. Try another word such as flower.")}</p>}
    </div>}
  </div>;
}

// ---------- text ----------
export const textPresets: { key: string; ar: string; en: string; patch: Partial<TextLayer> }[] = [
  { key: "foil", ar: "ذهبي فخم", en: "Gold foil", patch: { font: "deco", effect: "foil", colour: "#c9a253", size: 44 } },
  { key: "script", ar: "خط يدوي", en: "Script", patch: { font: "script", effect: "none", size: 52 } },
  { key: "chrome", ar: "كروم ألفينات", en: "Y2K chrome", patch: { font: "display", effect: "chrome", colour: "#e8ecf3", size: 52 } },
  { key: "neon", ar: "نيون", en: "Neon sign", patch: { font: "neon", effect: "neon", colour: "#ff2fd0", size: 44 } },
  { key: "sticker", ar: "ستيكر", en: "Bubble sticker", patch: { font: "rounded", effect: "sticker", colour: "#ff6f91", colour2: "#ffffff", size: 48 } },
  { key: "retro", ar: "ريترو", en: "70s retro", patch: { font: "groovy", effect: "retro", colour: "#e3762d", colour2: "#4a2511", size: 50 } },
  { key: "pixel", ar: "بكسل", en: "Pixel", patch: { font: "pixel", effect: "none", size: 30 } },
  { key: "marker", ar: "قلم وهايلايت", en: "Marker", patch: { font: "marker", effect: "highlight", colour2: "#ffe45c", size: 30 } },
  { key: "ruqaa", ar: "رقعة", en: "Ruqaa", patch: { font: "ruqaa", effect: "none", size: 48 } },
  { key: "kufi", ar: "كوفي", en: "Kufi", patch: { font: "kufi", effect: "none", size: 40 } },
  { key: "outline", ar: "مفرّغ", en: "Outline", patch: { font: "display", effect: "outline", size: 48 } },
  { key: "3d", ar: "ثلاثي الأبعاد", en: "3D block", patch: { font: "display", effect: "extrude", size: 52 } },
];
export function TextPanel({ t, ar, scene, onAdd, selectedText, onStyle, onScene, namePreview, setNamePreview }: {
  t: T; ar: boolean; scene: Scene; onAdd: Add; selectedText: TextLayer | null; onStyle: (patch: Partial<TextLayer>) => void;
  onScene: (next: Scene) => void; namePreview: "sample" | "none"; setNamePreview: (value: "sample" | "none") => void;
}) {
  const ink = scene.layers.find((l): l is TextLayer => l.kind === "text")?.colour ?? "#2f2a26";
  const base = (text: string, size: number, font: TextLayer["font"], field?: TextField): TextLayer => ({
    id: newId(), kind: "text", ...at(scene), w: 380, h: Math.max(40, size * 2.4), rotation: 0, opacity: 1, motion: motion("fade", .2),
    text, ...(field ? { field } : {}), font, size, colour: ink, align: "center", bold: false, spacing: 0, line: 1.3, effect: "none", curve: 0,
  });
  const missing = (Object.keys(fieldNames) as TextField[]).filter(f => !scene.layers.some(l => l.kind === "text" && l.field === f));
  return <div className="panel-stack">
    <div className="text-adds">
      <button type="button" className="text-add big" onClick={() => onAdd(base(t("عنوان", "Add a heading"), 44, "serif"))}>{t("عنوان كبير", "Add a heading")}</button>
      <button type="button" className="text-add mid" onClick={() => onAdd(base(t("عنوان فرعي", "Add a subheading"), 24, "cairo"))}>{t("عنوان فرعي", "Add a subheading")}</button>
      <button type="button" className="text-add small" onClick={() => onAdd(base(t("نص صغير", "Add a little body text"), 16, "modern"))}>{t("نص صغير", "Add body text")}</button>
    </div>
    <section className="magic-fields" aria-labelledby="magic-title">
      <h4 className="panel-sub" id="magic-title"><Icon name="users" size={15} />{t("اسم كل ضيف", "Each guest's name")}</h4>
      <p className="panel-hint">{t("حقول الاسم تتعبى لكل ضيف من قائمتكم لما ترسلون له رابطه الخاص.", "Name fields fill in for every guest on your list when you send their personal link.")}</p>
      <button type="button" className="secondary-wide" onClick={() => onAdd({ ...base(t("أهلًا {first_name}", "Dear {first_name}"), 30, "script"), motion: motion("fade", .4) })}>
        <Icon name="plus" size={15} />{t("أضيفوا ترحيب باسم الضيف", "Add a greeting with the guest's name")}</button>
      {selectedText && !selectedText.field && <div className="chip-row" role="group" aria-label={t("أضيفوا للنص المختار", "Add to the selected text")}>
        {(Object.keys(mergeLabels) as MergeField[]).map(field => <button key={field} type="button" onClick={() => onStyle({ text: (selectedText.text + " {" + field + "}").trim() })}>+ {mergeLabels[field][ar ? 0 : 1]}</button>)}
      </div>}
      <div className="seg" role="group" aria-label={t("المعاينة", "Preview")}>
        <button type="button" aria-pressed={namePreview === "sample"} onClick={() => setNamePreview("sample")}>{t("باسم ضيف", "With a guest name")}</button>
        <button type="button" aria-pressed={namePreview === "none"} onClick={() => setNamePreview("none")}>{t("بدون اسم", "Without a name")}</button>
      </div>
      <label className="ctl"><span>{t("لما ما يكون فيه اسم، اكتبوا", "When there is no name, show")}</span>
        <input dir="auto" maxLength={40} value={scene.guestFallback ?? ""} placeholder={defaultFallback(ar ? "ar" : "en")} onChange={e => onScene({ ...scene, guestFallback: e.target.value })} /></label>
    </section>
    {missing.length > 0 && <>
      <h4 className="panel-sub">{t("رجّعوا تفاصيل الدعوة", "Put event details back")}</h4>
      <div className="chip-row">{missing.map(f => <button key={f} type="button" onClick={() => onAdd(base("", f === "names" ? 44 : 18, f === "names" ? "serif" : "cairo", f))}>+ {ar ? fieldNames[f][0] : fieldNames[f][1]}</button>)}</div>
    </>}
    <h4 className="panel-sub">{selectedText ? t("طبّقوا ستايل على النص المختار", "Apply a style to the selected text") : t("ستايلات جاهزة", "Text styles")}</h4>
    <div className="style-grid">
      {textPresets.map(p => <button key={p.key} type="button" className="style-tile" onClick={() => selectedText ? onStyle(p.patch) : onAdd({ ...base(ar ? "دعوة" : "Party", p.patch.size ?? 44, "serif"), ...p.patch })}>
        <Thumb size={120} ratio={.42} deps={[p.key, ar]} draw={async (ctx, w, h) => {
          ctx.fillStyle = p.key === "neon" || p.key === "chrome" ? "#14141c" : "#f6f2ea"; ctx.fillRect(0, 0, w, h);
          ctx.translate(w / 2, h / 2);
          const layer: TextLayer = { ...base(ar ? "دعوة" : "Party", 26, "serif"), ...p.patch, size: 26, w: w - 10, h: h - 6, x: 0, y: 0, colour: p.patch.colour ?? "#2f2a26", motion: stillMotion };
          await document.fonts.load("26px " + (layer.font === "deco" ? "CinzelDecorative" : "Amiri")).catch(() => []);
          await drawLayer(ctx, layer, { facts: { title: "", names: "", wording: "", date: "", time: "", venue: "", rsvp: "" }, language: ar ? "ar" : "en" }, true);
        }} />
        <span>{ar ? p.ar : p.en}</span>
      </button>)}
    </div>
  </div>;
}

// ---------- photos ----------
export function PhotosPanel({ t, scene, onAdd, onScene, references }: { t: T; scene: Scene; onAdd: Add; onScene: SceneChange; references: string[] }) {
  const input = useRef<HTMLInputElement>(null), whole = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const uploaded = Array.from(new Set(scene.layers.flatMap(l => l.kind === "photo" ? [l.src] : []).concat(references)));
  function addPhoto(src: string) {
    onAdd({ id: newId(), kind: "photo", src, ...at(scene), w: 260, h: 320, rotation: 0, opacity: 1, motion: motion("fade", .2), mask: "rounded", filter: "none", fit: "cover", zoom: 1, panX: 0, panY: 0 });
  }
  async function read(files: FileList | null, use: (src: string) => void) {
    if (!files?.length) return;
    setError(""); setBusy(true);
    try { for (const file of Array.from(files).slice(0, 6)) use(await readPhoto(file)); }
    catch { setError(t("الصورة لازم تكون JPG أو PNG أو WebP وأصغر من ١٥ ميقا.", "Use a JPG, PNG or WebP under 15 MB.")); }
    finally { setBusy(false); }
  }
  function useWhole(src: string) {
    onScene({
      ...scene, bg: { ...scene.bg, photo: src, photoFit: "contain", photoOpacity: 1, texture: "flat", border: "none", shape: "rectangle" },
      layers: scene.layers.map(l => l.kind === "text" ? { ...l, hidden: true } : l),
    });
  }
  return <div className="panel-stack">
    <button type="button" className="upload-zone" onClick={() => input.current?.click()} aria-busy={busy}>
      <Icon name="upload" size={22} />
      <b>{t("ارفعوا صور أو قطع تصميم", "Upload photos or design pieces")}</b>
      <small>{t("صور، رسومات PNG شفافة، شعارات. تقدرون تحركونها وتقصونها وتضيفون لها حركة.", "Photos, transparent PNG art, logos. Move, crop, mask and animate them.")}</small>
    </button>
    <input ref={input} hidden type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple onChange={e => { void read(e.target.files, addPhoto); e.target.value = ""; }} />
    <button type="button" className="secondary-wide" onClick={() => whole.current?.click()}>
      {t("عندي دعوة جاهزة، استخدموها كاملة", "I have a finished card, use it whole")}
    </button>
    <input ref={whole} hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { void read(e.target.files, useWhole); e.target.value = ""; }} />
    <small className="panel-hint">{t("نخلي تفاصيل الحفل للصفحة اللي يفتحها الضيف، ونقدر نحرك دعوتكم بالظرف.", "We keep the event details for the guest page and can still open your card from an envelope.")}</small>
    {error && <p className="field-error" role="alert">{error}</p>}
    {uploaded.length > 0 && <>
      <h4 className="panel-sub">{t("صوركم", "Your images")}</h4>
      <div className="element-grid photos">
        {uploaded.map((src, i) => <div key={i} className="photo-tile">
          <img src={src} alt="" />
          <button type="button" onClick={() => addPhoto(src)}>{t("أضيفوها", "Add")}</button>
          <button type="button" onClick={() => onScene({ ...scene, bg: { ...scene.bg, photo: src, photoFit: "cover", photoOpacity: 1 } })}>{t("خلفية", "Background")}</button>
        </div>)}
      </div>
    </>}
    {scene.bg.photo && <button type="button" className="secondary-wide" onClick={() => onScene({ ...scene, bg: { ...scene.bg, photo: undefined }, layers: scene.layers.map(l => l.kind === "text" ? { ...l, hidden: false } : l) })}>
      {t("شيلوا صورة الخلفية", "Remove the background photo")}
    </button>}
  </div>;
}

// ---------- paper ----------
export function PaperPanel({ t, ar, scene, onScene }: { t: T; ar: boolean; scene: Scene; onScene: SceneChange }) {
  const bg = scene.bg;
  const set = (patch: Partial<Scene["bg"]>) => onScene({ ...scene, bg: { ...bg, ...patch } });
  const current = sceneColours(scene);
  return <div className="panel-stack">
    <Section title={t("ألوان جاهزة", "Palettes")}>
      <p className="panel-hint">{t("ضغطة وحدة تلوّن التصميم كله.", "One tap recolours the whole design.")}</p>
      <div className="palette-grid">
        {palettes.map(p => <button key={p.key} type="button" className="palette-tile" onClick={() => onScene({ ...recolour(scene, current, p.colours), desk: p.colours[3] })}>
          <span className="swatches">{p.colours.map(c => <i key={c} style={{ background: c }} />)}</span>{ar ? p.ar : p.en}
        </button>)}
      </div>
    </Section>
    <Section title={t("الورق", "Paper")}>
      <Choice label={t("التلوين", "Fill")} value={bg.gradient} options={gradients.map(g => [g, gradientLabels[g][ar ? 0 : 1]] as const)} onChange={gradient => set({ gradient })} />
      <Colour label={t("اللون", "Colour")} value={bg.colour} onChange={colour => set({ colour, ...(bg.gradient === "none" ? { colour2: colour } : {}) })} />
      {bg.gradient !== "none" && <Colour label={t("اللون الثاني", "Second colour")} value={bg.colour2} onChange={colour2 => set({ colour2 })} />}
      {bg.gradient === "linear" && <Range label={t("الاتجاه", "Angle")} value={bg.angle} min={0} max={360} onChange={angle => set({ angle })} unit="°" />}
      <h4 className="panel-sub">{t("الملمس", "Texture")}</h4>
      <div className="texture-grid">
        {textures.map(tx => <button key={tx} type="button" aria-pressed={bg.texture === tx} onClick={() => set({ texture: tx, textureStrength: tx === "flat" ? 0 : Math.max(bg.textureStrength, .35) })}>
          <Thumb size={54} ratio={1} deps={[tx, bg.colour, bg.textureColour]} draw={async ctx => {
            ctx.scale(54 / 160, 54 / 160);
            ctx.translate(-190, -400);
            await drawBackground(ctx, { ...scene, bg: { ...bg, texture: tx, textureStrength: Math.max(.5, bg.textureStrength), photo: undefined, border: "none", shape: "rectangle", gradient: "none" } });
          }} />
          <span>{textureLabels[tx][ar ? 0 : 1]}</span>
        </button>)}
      </div>
      {bg.texture !== "flat" && <>
        <Colour label={t("لون الملمس", "Texture colour")} value={bg.textureColour} onChange={textureColour => set({ textureColour })} />
        <Range label={t("قوة الملمس", "Strength")} value={bg.textureStrength} min={0} max={1} step={.05} onChange={textureStrength => set({ textureStrength })} />
      </>}
      <Choice label={t("شكل الكرت", "Card shape")} value={bg.shape} options={paperShapes.map(s => [s, shapeLabels[s][ar ? 0 : 1]] as const)} onChange={shape => set({ shape })} />
      {bg.photo && <Range label={t("وضوح صورة الخلفية", "Background photo opacity")} value={bg.photoOpacity} min={0} max={1} step={.05} onChange={photoOpacity => set({ photoOpacity })} />}
      <Colour label={t("لون الصفحة حول الكرت", "Page colour around the card")} value={scene.desk} onChange={desk => onScene({ ...scene, desk })} />
    </Section>
    <Section title={t("الإطار", "Border")}>
      <div className="texture-grid">
        {borders.map(b => <button key={b} type="button" aria-pressed={bg.border === b} onClick={() => set({ border: b })}>
          <Thumb size={54} ratio={1.4} deps={[b, bg.colour, bg.borderColour]} draw={async ctx => {
            ctx.scale(54 / SW, 54 * 1.4 / SH * .97);
            await drawBackground(ctx, { ...scene, bg: { ...bg, border: b, texture: "flat", photo: undefined, borderWidth: Math.max(4, bg.borderWidth * 3), borderInset: 40 } });
          }} />
          <span>{borderLabels[b][ar ? 0 : 1]}</span>
        </button>)}
      </div>
      {bg.border !== "none" && <>
        <Colour label={t("لون الإطار", "Border colour")} value={bg.borderColour} onChange={borderColour => set({ borderColour })} />
        <Range label={t("المسافة من الحافة", "Distance from edge")} value={bg.borderInset} min={0} max={80} onChange={borderInset => set({ borderInset })} />
        <Range label={t("السماكة", "Thickness")} value={bg.borderWidth} min={.5} max={8} step={.5} onChange={borderWidth => set({ borderWidth })} />
      </>}
    </Section>
  </div>;
}

// ---------- envelope & opening ----------
export function EnvelopePanel({ t, ar, scene, onScene, onPreview }: { t: T; ar: boolean; scene: Scene; onScene: SceneChange; onPreview: () => void }) {
  const e = scene.envelope;
  const set = (patch: Partial<Scene["envelope"]>) => onScene({ ...scene, envelope: { ...e, ...patch } });
  return <div className="panel-stack">
    <h4 className="panel-sub">{t("كيف تنفتح الدعوة", "How it opens")}</h4>
    <div className="opening-grid" role="radiogroup" aria-label={t("طريقة الفتح", "Opening")}>
      {openings.map(o => <button key={o} type="button" role="radio" aria-checked={scene.opening === o} onClick={() => onScene({ ...scene, opening: o })}>
        <span className={"opening-icon " + o} aria-hidden="true" style={{ ["--env" as string]: e.colour, ["--paper" as string]: scene.bg.colour }}><i /><b /></span>
        <strong>{openingLabels[o][ar ? 0 : 1]}</strong>
        <small>{openingLabels[o][ar ? 2 : 3]}</small>
      </button>)}
    </div>
    <button type="button" className="secondary-wide" onClick={onPreview}><Icon name="play" size={16} />{t("شوفوها مثل الضيف", "Preview as a guest")}</button>
    <Section title={t("الظرف", "Envelope")}>
      <Choice label={t("الشكل", "Style")} value={e.style} options={envelopeStyles.map(s => [s, envelopeLabels[s][ar ? 0 : 1]] as const)} onChange={style => set({ style })} />
      <Colour label={t("لون الظرف", "Envelope colour")} value={e.colour} onChange={colour => set({ colour })} />
      <Colour label={t("البطانة من داخل", "Inside lining")} value={e.liner} onChange={liner => set({ liner })} />
      <Choice label={t("نقشة البطانة", "Lining pattern")} value={e.linerTexture} options={textures.map(x => [x, textureLabels[x][ar ? 0 : 1]] as const)} onChange={linerTexture => set({ linerTexture })} />
      <Choice label={t("الختم", "Seal")} value={e.seal} options={seals.map(s => [s, sealLabels[s][ar ? 0 : 1]] as const)} onChange={seal => set({ seal })} />
      {e.seal !== "none" && <Colour label={t("لون الختم", "Seal colour")} value={e.sealColour} onChange={sealColour => set({ sealColour })} />}
      {e.seal === "monogram" && <label className="ctl"><span>{t("الحروف", "Letters")}</span><input value={e.monogram} maxLength={3} onChange={ev => set({ monogram: ev.target.value })} /></label>}
    </Section>
  </div>;
}

// ---------- layers ----------
export function LayersPanel({ t, ar, scene, selected, onSelect, onScene, label }: {
  t: T; ar: boolean; scene: Scene; selected: string | null; onSelect: (id: string) => void; onScene: SceneChange; label: (l: Layer) => string;
}) {
  const list = [...scene.layers].reverse();
  const patch = (id: string, p: Partial<Layer>) => onScene({ ...scene, layers: scene.layers.map(l => l.id === id ? { ...l, ...p } as Layer : l) });
  const shift = (id: string, by: number) => {
    const i = scene.layers.findIndex(l => l.id === id), j = Math.max(0, Math.min(scene.layers.length - 1, i + by));
    if (i === j) return;
    const layers = [...scene.layers];
    const [l] = layers.splice(i, 1);
    layers.splice(j, 0, l);
    onScene({ ...scene, layers });
  };
  return <div className="panel-stack">
    <p className="panel-hint">{t("اللي فوق في القائمة يطلع فوق في الدعوة.", "Top of the list sits on top of the card.")}</p>
    <ol className="layer-list">
      {list.map(l => <li key={l.id} className={l.id === selected ? "selected" : ""}>
        <button type="button" className="layer-name" onClick={() => onSelect(l.id)} aria-pressed={l.id === selected}>
          <span className={"kind " + l.kind} aria-hidden="true" />{label(l)}{moves(l.motion) && <small className="moves" role="img" aria-label={t("متحرك", "animated")}><Icon name="play" size={10} /></small>}
        </button>
        <button type="button" onClick={() => shift(l.id, 1)} aria-label={t("لفوق", "Move up")}><Icon name="up" size={15} /></button>
        <button type="button" onClick={() => shift(l.id, -1)} aria-label={t("لتحت", "Move down")}><Icon name="down" size={15} /></button>
        <button type="button" onClick={() => patch(l.id, { hidden: !l.hidden })} aria-pressed={!!l.hidden} aria-label={l.hidden ? t("إظهار", "Show") : t("إخفاء", "Hide")}><Icon name={l.hidden ? "hide" : "eye"} size={15} /></button>
        <button type="button" onClick={() => patch(l.id, { locked: !l.locked })} aria-pressed={!!l.locked} aria-label={l.locked ? t("فك القفل", "Unlock") : t("قفل", "Lock")}><Icon name={l.locked ? "lock" : "unlock"} size={15} /></button>
      </li>)}
    </ol>
    {!list.length && <p className="panel-hint">{ar ? "ما فيه عناصر للحين." : "No layers yet."}</p>}
  </div>;
}

// ---------- event details ----------
export function DetailsPanel({ t, inv, onInvitation }: { t: T; inv: Invitation; onInvitation: (inv: Invitation) => void }) {
  const f = inv.facts;
  const set = (patch: Partial<Invitation["facts"]>) => onInvitation({ ...inv, facts: { ...f, ...patch } });
  return <div className="panel-stack details-form">
    <label className="ctl"><span>{t("العنوان", "Heading")}</span><input value={f.title} maxLength={56} onChange={e => set({ title: e.target.value })} /></label>
    <label className="ctl"><span>{t("الأسماء", "Names")}</span><input value={f.names} maxLength={80} onChange={e => set({ names: e.target.value })} /></label>
    <label className="ctl"><span>{t("نص الدعوة", "Wording")}</span><textarea rows={3} value={f.wording} maxLength={220} onChange={e => set({ wording: e.target.value })} /></label>
    <div className="two">
      <label className="ctl"><span>{t("التاريخ", "Date")}</span><input type="date" value={f.date} onChange={e => set({ date: e.target.value })} /></label>
      <label className="ctl"><span>{t("الوقت", "Time")}</span><input type="time" value={f.time} onChange={e => set({ time: e.target.value })} /></label>
    </div>
    <Choice label={t("التقويم", "Calendar")} value={inv.calendar ?? "gregory"} options={[["gregory", t("ميلادي", "Gregorian")], ["islamic-umalqura", t("هجري", "Hijri")], ["both", t("الاثنين", "Both")]] as const} onChange={calendar => onInvitation({ ...inv, calendar: calendar as CalendarDisplay })} />
    {f.date && <small className="panel-hint" dir="auto">{dateLabel(f, inv.language, inv.calendar)}</small>}
    <label className="ctl"><span>{t("المكان", "Venue")}</span><input value={f.venue} maxLength={110} onChange={e => set({ venue: e.target.value })} /></label>
    <label className="ctl"><span>{t("رابط الموقع", "Map link")}</span><input type="url" dir="ltr" placeholder="https://maps.google.com/…" value={inv.locationUrl ?? ""} onChange={e => onInvitation({ ...inv, locationUrl: e.target.value })} /></label>
    <label className="ctl"><span>{t("إيميل الردود (اختياري)", "Reply email (optional)")}</span><input type="email" dir="ltr" value={f.rsvp} maxLength={120} onChange={e => set({ rsvp: e.target.value })} /></label>
    <Choice label={t("لغة الدعوة", "Invitation language")} value={inv.language} options={[["ar", "العربية"], ["en", "English"]] as const} onChange={language => onInvitation({ ...inv, language: language as Language })} />
    <Toggle label={t("زر إضافة للتقويم", "Add-to-calendar button")} value={inv.showCalendar !== false} onChange={v => onInvitation({ ...inv, showCalendar: v })} />
    <Toggle label={t("زر الموقع", "Map button")} value={inv.showLocation !== false} onChange={v => onInvitation({ ...inv, showLocation: v })} />
  </div>;
}
export { fontKeys, fontLabel };
