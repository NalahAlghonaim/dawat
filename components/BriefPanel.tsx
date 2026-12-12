import { useRef, useState } from "react";
import { readReference } from "../lib/references";
import type { Draft, GuestTone, Reference } from "../lib/invitation";
import { TonePicker } from "./TonePicker";
import { Icon } from "./Icon";
export interface Services {
  provider: "claude" | "local" | "nebius" | "unavailable";
  nebius: boolean;
  localAvailable: boolean;
  vision: boolean;
  illustration: boolean;
  designer: boolean;
}
export function BriefPanel({
  draft,
  update,
  services,
  localOnly,
  setLocalOnly,
  illustration,
  setIllustration,
  sponsor,
  animateArtwork,
  setAnimateArtwork,
  generate,
  busy,
  onLoadingChange,
  onTone,
}: {
  draft: Draft;
  update: (changes: Partial<Draft>) => void;
  services: Services;
  localOnly: boolean;
  setLocalOnly: (v: boolean) => void;
  illustration: boolean;
  setIllustration: (v: boolean) => void;
  sponsor: boolean;
  animateArtwork: boolean;
  setAnimateArtwork: (v: boolean) => void;
  generate: () => void;
  busy: boolean;
  onLoadingChange: (loading: boolean) => void;
  onTone: (tone: GuestTone) => void;
}) {
  const ar = draft.ui === "ar",
    t = (a: string, e: string) => (ar ? a : e);
  const picker = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false),
    [err, setErr] = useState("");
  async function add(files: FileList | null) {
    if (!files?.length) return;
    setErr("");
    if (files.length + draft.references.length > 5) {
      setErr(t("الحد خمس صور.", "Choose up to five images."));
      return;
    }
    setUploading(true);
    onLoadingChange(true);
    try {
      const refs = await Promise.all(Array.from(files).map(readReference));
      update({ references: [...draft.references, ...refs] });
    } catch {
      setErr(
        t(
          "اختاري صورة JPG أو PNG أو WebP سليمة، حتى ٨ م.ب.",
          "Choose a valid JPG, PNG or WebP up to 8 MB.",
        ),
      );
    } finally {
      setUploading(false);
      onLoadingChange(false);
      if (picker.current) picker.current.value = "";
    }
  }
  function edit(id: string, patch: Partial<Reference>) {
    update({
      references: draft.references.map((r) =>
        r.id === id ? { ...r, ...patch } : r,
      ),
    });
  }
  return (
    <div className="brief-panel">
      <label className="brief-label" htmlFor="brief">
        {t("وش في بالك؟", "What do you have in mind?")}
      </label>
      <textarea
        id="brief"
        rows={3}
        dir="auto"
        maxLength={2000}
        placeholder={t(
          "أبي دعوة زواج بنقشة نخيل وألوان زيتونية، وأحب يكون النص بسيط ودافي…",
          "A garden wedding, olive ink and an engraving of date palms. Keep the wording warm and simple…",
        )}
        value={draft.brief}
        onChange={(e) => update({ brief: e.target.value })}
      />
      <div className="reference-title">
        <b>{t("صور الإلهام", "Inspiration images")}</b>
        <span>{t("اختياري", "Optional")}</span>
      </div>
      <input
        ref={picker}
        className="file-input"
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp"
        tabIndex={-1}
        aria-label={t("اختيار صور الإلهام", "Choose reference images")}
        onChange={(e) => void add(e.target.files)}
      />
      <button
        className="dropzone"
        disabled={uploading || draft.references.length >= 5}
        onClick={() => picker.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (!busy && !uploading) void add(e.dataTransfer.files);
        }}
      >
        <span className="upload-icon">
          <Icon name="upload" />
        </span>
        <span>
          <b>
            {uploading
              ? t("جارٍ تجهيز الصور…", "Reading images…")
              : t("أضيفي صور تلهمك", "Add images that inspire you")}
          </b>
          <small>{t("حتى ٥ صور", "Up to 5 images")} · JPG, PNG, WebP</small>
        </span>
      </button>
      {err && (
        <p role="alert" className="error">
          {err}
        </p>
      )}
      <div className="refs">
        {draft.references.map((r, i) => (
          <div className="ref-row" key={r.id}>
            <img src={r.preview} alt={t("مرجع ", "Reference ") + (i + 1)} />
            <div>
              <select
                aria-label={t("محور المرجع ", "Reference focus ") + (i + 1)}
                value={r.focus}
                onChange={(e) =>
                  edit(r.id, { focus: e.target.value as Reference["focus"] })
                }
              >
                <option value="palette">
                  {t("خذي الألوان", "Use the colours")}
                </option>
                <option value="composition">
                  {t("خذي التكوين", "Use the composition")}
                </option>
                <option value="artwork">
                  {t("استخدمي رسمتي كما هي", "Use my own artwork")}
                </option>
                <option value="mood">
                  {t("استلهمي الأجواء", "Use the mood")}
                </option>
              </select>
              {r.focus === "artwork" && (
                <small>
                  {t(
                    "اختاري هذا لرسم تملكين حق استخدامه.",
                    "Choose this for artwork you own or can reuse.",
                  )}
                </small>
              )}
              <input
                aria-label={t("ملاحظة للمرجع ", "Reference note ") + (i + 1)}
                dir="auto"
                maxLength={200}
                placeholder={t(
                  "وش عجبك في الصورة؟",
                  "What do you like about it?",
                )}
                value={r.note}
                onChange={(e) => edit(r.id, { note: e.target.value })}
              />
              <span className="swatches">
                {r.colours.map((c) => (
                  <i key={c} style={{ backgroundColor: c }} />
                ))}
              </span>
            </div>
            <button
              type="button"
              className="icon-button"
              aria-label={t("حذف المرجع ", "Remove reference ") + (i + 1)}
              onClick={() =>
                update({
                  references: draft.references.filter((x) => x.id !== r.id),
                })
              }
            >
              <Icon name="close" size={16} />
            </button>
          </div>
        ))}
      </div>
      <TonePicker ui={draft.ui} tone={draft.tone ?? "plural"} onChange={onTone} />
      {!sponsor && services.localAvailable && services.provider !== "local" && (
        <label className="check-label">
          <input type="checkbox" checked={localOnly}
            onChange={event => setLocalOnly(event.target.checked)} />
          {t("تصميم خاص على هذا الجهاز", "Design privately on this device")}
        </label>
      )}
      {!localOnly && services.illustration && (
        <div className="art-options">
          <label className="check-label">
            <input type="checkbox" checked={illustration}
              onChange={event => setIllustration(event.target.checked)} />
            <span>
              {t("إضافة رسم خاص", "Add a custom illustration")}
              <small>{t("توليد صورة إضافية من وصفك ومراجعك.", "Generate paper artwork from your brief and references. Additional image layers are optional.")}</small>
            </span>
          </label>
          {illustration && !sponsor && services.provider === "claude" && (
            <label className="check-label">
              <input type="checkbox" checked={animateArtwork}
                onChange={event => setAnimateArtwork(event.target.checked)} />
              {t("السماح بطبقات صور إضافية · حتى خمس صور إجمالًا", "Allow additional image layers · up to five images total")}
            </label>
          )}
        </div>
      )}
      <p className="generation-budget">{t("التوليد يحتاج حسابًا مؤكّدًا. الحد اليومي ١٠ تصاميم و٥ صور للحساب. تستهلك المحاولات الفاشلة الحصة المحجوزة.", "Generation requires a confirmed account. Daily allowance is 10 designs and 5 images per account. Failed attempts use their reserved allowance.")} <a href={"/sign-in?lang=" + draft.ui}>{t("دخول", "Sign in")}</a></p>
      <div className="generate-row">
        <button className="primary"
          disabled={busy || uploading || draft.brief.trim().length < 4 || (sponsor ? !services.nebius : services.provider === "unavailable")}
          onClick={generate}>
          <Icon name="pen" />
          {busy ? t("جارٍ تصميم الدعوة…", "Designing invitation…") : t("تصميم دعوتي", "Generate invitation")}
        </button>
        {sponsor && <span className="provider" dir="ltr">Nebius Token Factory</span>}
      </div>
      {(sponsor ? !services.nebius : services.provider === "unavailable") && (
        <small>{t("يمكنك البدء من القوالب حتى يتاح التوليد.", "You can start from a template while generation is unavailable.")}</small>
      )}
      {!localOnly && services.provider !== "local" && (sponsor ? services.nebius : services.provider !== "unavailable") && (
        <details className="processing-info">
          <summary>{t("كيف يُستخدم وصفي؟", "How is my brief used?")}</summary>
          <p>{sponsor || services.provider === "nebius"
            ? t("يستخدم Nebius وصفك وتفضيلات المراجع لتوليد الدعوة.", "Nebius uses your brief and reference preferences to generate the invitation.")
            : t("يستخدم Claude الوصف وصور المراجع لصياغة النص وترتيب عناصر الدعوة.", "Claude uses your brief and reference previews to write and lay out the invitation.")}</p>
          {illustration && <p>{t("تستخدم OpenAI الوصف وصور المراجع عند تفعيل الرسم الخاص.", "OpenAI receives the brief and reference previews when custom illustration is selected.")}</p>}
        </details>
      )}
    </div>
  );
}
