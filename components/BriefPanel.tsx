import { useRef, useState } from "react";
import { readReference } from "../lib/references";
import type { Draft, Reference } from "../lib/invitation";
import { Icon } from "./Icon";
export interface Services {
  provider: "local" | "nebius";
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
  originalDesign,
  setOriginalDesign,
  animateArtwork,
  setAnimateArtwork,
  generate,
  busy,
  onLoadingChange,
}: {
  draft: Draft;
  update: (changes: Partial<Draft>) => void;
  services: Services;
  localOnly: boolean;
  setLocalOnly: (v: boolean) => void;
  illustration: boolean;
  setIllustration: (v: boolean) => void;
  originalDesign: boolean;
  setOriginalDesign: (v: boolean) => void;
  animateArtwork: boolean;
  setAnimateArtwork: (v: boolean) => void;
  generate: () => void;
  busy: boolean;
  onLoadingChange: (loading: boolean) => void;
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
      {services.provider === "nebius" && services.localAvailable && (
        <label className="check-label">
          <input type="checkbox" checked={localOnly} disabled={busy}
            onChange={event => setLocalOnly(event.target.checked)} />
          {t("استخدام النموذج المحلي على جهازي", "Use the on-device model")}
        </label>
      )}
      {!localOnly && services.designer && (
        <label className="check-label">
          <input type="checkbox" checked={originalDesign} disabled={busy}
            onChange={event => setOriginalDesign(event.target.checked)} />
          {t("تكوين ورسوم أصلية عبر Claude", "Original layout and vector artwork with Claude")}
        </label>
      )}
      {!localOnly && (
        <label className="check-label">
          <input
            type="checkbox"
            checked={illustration}
            disabled={busy || !services.illustration}
            onChange={(e) => {
              setIllustration(e.target.checked);
              if (e.target.checked && services.designer) setOriginalDesign(true);
            }}
          />
          {t(
            "رسوم وتفاصيل مولّدة من الوصف والمراجع عبر OpenAI",
            "Generate detailed artwork from the brief and references with OpenAI",
          )}
        </label>
      )}
      {!localOnly && !services.illustration && (
        <small>{t(
          "توليد الخامات والرسوم التفصيلية يحتاج إلى تفعيل خدمة الصور. توليد التكوين والرسوم المتجهة متاح عبر Claude.",
          "Detailed textures and illustrations require a connected image service. Claude can generate layouts and vector decoration.",
        )}</small>
      )}
      {!localOnly && illustration && originalDesign && draft.format !== "image" && (
        <label className="check-label">
          <input type="checkbox" checked={animateArtwork} disabled={busy}
            onChange={event => setAnimateArtwork(event.target.checked)} />
          {t("عنصر متحرك مستقل · يولّد صورتين", "Separate animated foreground · generates two images")}
        </label>
      )}
      <div className="generate-row">
        <button
          className="primary"
          disabled={busy || uploading || draft.brief.trim().length < 4}
          onClick={generate}
        >
          <Icon name="pen" />
          {busy
            ? t("جارٍ تصميم الدعوة…", "Designing invitation…")
            : t("صمّمي دعوتي", "Generate invitation")}
        </button>
        <span className="provider">
          {services.provider === "local" || localOnly
            ? t("النموذج على جهازك", "On-device model")
            : "Nebius Token Factory"}
          {!localOnly && originalDesign && " + Claude"}
        </span>
      </div>
      {!localOnly && services.provider === "nebius" && (
        <small>
          {t(
            "يُرسل الوصف وتفضيلات المراجع إلى Nebius عند التصميم.",
            "Generation sends the brief and reference preferences to Nebius.",
          )}
          {services.vision &&
            t(
              " وتُرسل الصور المصغّرة أيضًا.",
              " Reference previews are also sent.",
            )}
        </small>
      )}
      {!localOnly && originalDesign && (
        <small>{t(
          "يُرسل الوصف وصور المراجع إلى Claude لتصميم تكوين جديد. يستخدم رصيد API.",
          "Your brief and reference images go to Claude for an original design using API credit.",
        )}</small>
      )}
      {!localOnly && illustration && (
        <small>
          {t(
            "ستُرسل صور المراجع والوصف إلى OpenAI لإنشاء الرسم.",
            "Your reference previews and brief will be sent to OpenAI to create the illustration.",
          )}
        </small>
      )}
    </div>
  );
}
