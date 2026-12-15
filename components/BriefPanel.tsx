import { useRef, useState } from "react";
import { readReference } from "../lib/references";
import type { Draft, GuestTone, Reference } from "../lib/invitation";
import { TonePicker } from "./TonePicker";
import { Icon } from "./Icon";
export interface Services {
  limitsEnabled?: boolean;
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
      setErr(t("خمس صور بالكثير.", "Up to five images."));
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
          "اختاروا صورة JPG أو PNG أو WebP سليمة، حتى ٨ م.ب.",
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
              ? t("نجهّز الصور…", "Reading images…")
              : t("أضيفوا صور تلهمك", "Add images that inspire you")}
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
                  {t("خذوا الألوان", "Use the colours")}
                </option>
                <option value="composition">
                  {t("خذوا التكوين", "Use the composition")}
                </option>
                <option value="artwork">
                  {t("استخدموا رسمتي كما هي", "Use my own artwork")}
                </option>
                <option value="mood">
                  {t("استلهموا الأجواء", "Use the mood")}
                </option>
              </select>
              {r.focus === "artwork" && (
                <small>
                  {t(
                    "اختاروها إذا الرسمة لك أو مسموح لك تستخدمونها.",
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
          {t("صمّموا على جهازك بس", "Design privately on this device")}
        </label>
      )}
      <p className="generation-budget">{t("جرّبوا تصميم مجاني اليوم بدون حساب. ", "Try one free design today, no account needed. ")}<a href={"/sign-in?lang=" + draft.ui}>{t("سجّلوا دخولكم لتصاميم أكثر", "Sign in for more")}</a></p>
      <p className="generation-replace-note">{t("التصميم الجديد ياخذ مكان مسودتك الحالية، وبنسألك قبل.", "A new design replaces your current draft. We’ll check with you first.")}</p>
      <div className="generate-row">
        <button className="primary"
          disabled={busy || uploading || draft.brief.trim().length < 4 || (sponsor ? !services.nebius : services.provider === "unavailable")}
          onClick={generate}>
          <Icon name="pen" />
          {busy ? t("نصمم دعوتك…", "Designing…") : t("صمّموا دعوتي", "Design my invitation")}
        </button>
        {sponsor && <span className="provider" dir="ltr">Nebius Token Factory</span>}
      </div>
      {(sponsor ? !services.nebius : services.provider === "unavailable") && (
        <small>{t("تقدرون تبدون من قالب أو ترفعون دعوتك.", "Start from a template or upload your own card for now.")}</small>
      )}
      {!localOnly && services.provider !== "local" && (sponsor ? services.nebius : services.provider !== "unavailable") && (
        <details className="processing-info">
          <summary>{t("وين يروح وصفي؟", "Where does my brief go?")}</summary>
          <p>{sponsor || services.provider === "nebius"
            ? t("نرسل وصفك وتفضيلات صورك لخدمة Nebius عشان تكتب الدعوة.", "Nebius uses your brief and reference preferences to generate the invitation.")
            : t("نرسل وصفك ونسخة مصغّرة من صورك لخدمة Claude عشان تكتب النص وترتب التصميم. ما نستخدمها لشي ثاني.", "Claude uses your brief and reference previews to write and lay out the invitation.")}</p>
          {services.illustration && <p>{t("وبعدها نرسل خطة التصميم وصوركم لخدمة OpenAI عشان ترسم الخلفية.", "Then the design plan and your images go to OpenAI to paint the artwork.")}</p>}
        </details>
      )}
    </div>
  );
}
