"use client";
import { useEffect, useState } from "react";
import {
  initialDraft,
  templates,
  templateSample,
  videoSeconds,
  validDate,
  type Draft,
  type Format,
  type Language,
  type Invitation,
} from "../lib/invitation";
import { loadDraft, saveDraft } from "../lib/drafts";
import { modelReference } from "../lib/references";
import { makeLayers } from "../lib/render";
import { guestPage, mp4, png, saveFile } from "../lib/export";
import { BriefPanel, type Services } from "../components/BriefPanel";
import { Templates } from "../components/Templates";
import { VideoSettings } from "../components/VideoSettings";
import { NebiusModelBadge } from "../components/NebiusModelBadge";
import { Preview } from "../components/Preview";
import { ClaudeDesignDetails } from "../components/ClaudeDesignDetails";
import { Editor } from "../components/Editor";
import { Icon, type IconName } from "../components/Icon";
type Tab = "brief" | "templates" | "text";
export default function Home() {
  const [draft, setDraft] = useState(initialDraft),
    [tab, setTab] = useState<Tab>("brief"),
    [ready, setReady] = useState(false);
  const [saved, setSaved] = useState(""),
    [busy, setBusy] = useState<"design" | "export" | "audio" | null>(null),
    [message, setMessage] = useState(""),
    [percent, setPercent] = useState(0);
  const [services, setServices] = useState<Services>({
      provider: "local",
      localAvailable: false,
      vision: false,
      illustration: false,
      designer: false,
    }),
    [illustration, setIllustration] = useState(false),
    [localOnly, setLocalOnly] = useState(false),
    [originalDesign, setOriginalDesign] = useState(false),
    [animateArtwork, setAnimateArtwork] = useState(false);
  const [result, setResult] = useState<{
    blob: Blob;
    name: string;
    url: string;
    format: Format;
  } | null>(null);
  const [loadingReferences, setLoadingReferences] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [confirmReplace, setConfirmReplace] = useState(false);
  const ar = draft.ui === "ar",
    t = (a: string, e: string) => (ar ? a : e);
  useEffect(() => {
    let alive = true;
    loadDraft()
      .then((d) => {
        if (!alive) return;
        const chosen = new URLSearchParams(location.search).get("lang");
        const ui = chosen === "en" || chosen === "ar" ? chosen : null;
        if (d) setDraft({ ...d, ...(ui ? { ui } : {}) });
        else if (ui) {
          const initial = initialDraft();
          setDraft({
            ...initial,
            ui,
            invitation: {
              ...initial.invitation,
              language: ui,
              facts: templateSample(initial.template, ui),
            },
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setReady(true);
      });
    fetch("/api/design")
      .then((r) => r.json())
      .then((x) => {
        if (alive) {
          setServices(x);
          setOriginalDesign(Boolean(x.designer));
          setIllustration(Boolean(x.illustration));
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    document.documentElement.lang = ar ? "ar-SA" : "en";
    document.documentElement.dir = ar ? "rtl" : "ltr";
  }, [ar]);
  useEffect(() => {
    if (!ready) return;
    let active = true;
    setSaved("saving");
    saveDraft(draft)
      .then(() => {
        if (active) setSaved("saved");
      })
      .catch(() => {
        if (active) setSaved("error");
      });
    return () => {
      active = false;
    };
  }, [ready, draft]);
  useEffect(
    () => () => {
      if (result) URL.revokeObjectURL(result.url);
    },
    [result],
  );
  function update(patch: Partial<Draft>) {
    setDraft((d) => ({ ...d, ...patch }));
    setMessage("");
    setResult(null);
    setConfirmReplace(false);
  }
  function change(invitation: Invitation) {
    update({ invitation, sample: false });
  }
  function language(language: Language) {
    update({
      invitation: {
        ...draft.invitation,
        language,
        facts: draft.sample
          ? templateSample(draft.template, language)
          : draft.invitation.facts,
      },
    });
  }
  function choose(key: string) {
    const template = templates.find((a) => a.key === key)!;
    update({
      template: key,
      proof: null,
      designProof: null,
      invitation: {
        ...draft.invitation,
        design: { ...template.design },
        facts: draft.sample
          ? templateSample(key, draft.invitation.language)
          : draft.invitation.facts,
        artwork: null,
      },
    });
    setTab("text");
  }
  function navigate(value: Tab) {
    if (busy) return;
    setTab(value);
    setMessage("");
    setConfirmReplace(false);
  }
  async function generate(replace = false) {
    if (!draft.sample && !replace) {
      setConfirmReplace(true);
      return;
    }
    setConfirmReplace(false);
    setBusy("design");
    setMessage("");
    setResult(null);
    try {
      const response = await fetch("/api/design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: draft.brief,
          language: draft.invitation.language,
          format: draft.format,
          refs: await Promise.all(draft.references.map(modelReference)),
          localOnly,
          illustration: !localOnly && illustration,
          originalDesign: !localOnly && originalDesign,
          animateArtwork: !localOnly && illustration && originalDesign && animateArtwork && draft.format !== "image",
        }),
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error);
      const ownedArt = draft.references.find((r) => r.focus === "artwork");
      if (ownedArt && !data.invitation.artwork) {
        data.invitation.artwork = ownedArt.image;
        data.invitation.artworkMode = "panel";
      }
      update({
        invitation: data.invitation,
        proof: data.proof,
        designProof: data.designProof ?? null,
        template: null,
        sample: false,
      });
      setTab("text");
      setMessage(
        data.motionWarning
          ? t("جهز التصميم، لكن تعذّر توليد العنصر المتحرك. الخلفية ثابتة.", "The design is ready, but its animated foreground could not be generated. The background is static.")
          : data.warning === "design" || data.warning === "design_art"
          ? t(
              "جهز النص، لكن تعذّر توليد التصميم الأصلي عبر Claude. المسودة تستخدم تكوينًا جاهزًا.",
              "The wording is ready, but Claude could not generate an original design. This draft uses a preset layout.",
            ) + (data.designStatus ? " (Claude HTTP " + data.designStatus + ")" : "")
          : data.warning
          ? t(
              "جهز النص والتصميم. تعذّر إنشاء الرسم الإضافي.",
              "Your layout and text are ready, but the detailed artwork request failed.",
            ) + (data.artStatus ? " (Image API HTTP " + data.artStatus + ")" : "")
          : t(
              "مسودتك جاهزة. راجعي الأسماء والتفاصيل قبل التحميل.",
              "Your draft is ready. Review the names and details before downloading.",
            ),
      );
    } catch (e) {
      const key = e instanceof Error ? e.message : "";
      if (key === "billing") {
        setMessage(services.localAvailable
          ? t("رصيد Nebius غير كافٍ. اختاري النموذج المحلي أعلاه لتصميم الدعوة على جهازك.", "Nebius requires billing credit. Select the on-device model above to generate locally.")
          : t("يتطلب Nebius رصيدًا. يمكنك اختيار قالب وتعديله الآن.", "Nebius requires billing credit. You can choose and edit a template now."));
        return;
      }
      setMessage(
        key === "quota"
          ? t(
              "وصلتِ للحد بالساعة. جرّبي لاحقًا.",
              "Hourly generation limit reached. Try again later.",
            )
          : key === "busy"
            ? t(
                "النموذج مشغول، جرّبي بعد قليل.",
                "The model is busy. Try again shortly.",
              )
            : t(
                "تعذّر الاتصال بالنموذج أو قراءة تصميمه. أعيدي المحاولة أو اختاري قالبًا.",
                "The model could not return a design. Retry or choose a template.",
              ),
      );
    } finally {
      setBusy(null);
    }
  }
  async function exportInvite() {
    const inv = draft.invitation,
      f = inv.facts;
    if (
      !f.names.trim() ||
      !f.title.trim() ||
      !f.wording.trim() ||
      !f.venue.trim() ||
      !validDate(f.date) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(f.time)
    ) {
      setTab("text");
      setMessage(
        t(
          "أكملي العنوان والأسماء والنص والتاريخ والوقت والمكان قبل التحميل.",
          "Complete the heading, names, wording, date, time and venue before downloading.",
        ),
      );
      return;
    }
    if (
      draft.format === "web" &&
      f.rsvp &&
      !/^[^\s@?,&#]+@[^\s@?,&#]+\.[^\s@?,&#]+$/.test(f.rsvp)
    ) {
      setTab("text");
      setMessage(
        t("راجعي بريد تأكيد الحضور.", "Check the RSVP email address."),
      );
      return;
    }
    setBusy("export");
    setMessage("");
    setPercent(0);
    setResult(null);
    try {
      const layers = await makeLayers(inv);
      const blob =
        draft.format === "image"
          ? await png(layers)
          : draft.format === "video"
            ? await mp4(
                layers,
                setPercent,
                videoSeconds(draft.videoSeconds),
                draft.soundtrack,
              )
            : guestPage(inv, layers);
      const ext = { image: "png", video: "mp4", web: "html" }[draft.format];
      const name =
        (f.names.replace(/[^\p{L}\p{M}\p{N} -]/gu, "").trim() || "invitation") +
        "." +
        ext;
      setResult({
        blob,
        name,
        url: URL.createObjectURL(blob),
        format: draft.format,
      });
      saveFile(blob, name);
      setMessage(t("ملف الدعوة جاهز.", "Your invitation file is ready."));
    } catch (e) {
      setMessage(
        e instanceof Error && e.message === "audio-codec"
          ? t(
              "تعذّر ترميز الصوت في هذا المتصفح. جرّبي Chrome أو Safari، أو اختاري بدون صوت.",
              "This browser cannot encode the soundtrack. Try Chrome or Safari, or choose Silent.",
            )
          : e instanceof Error && e.message === "codec"
            ? t(
                "هذا المتصفح لا يدعم ترميز الفيديو. افتحي الاستوديو في إصدار حديث من Chrome أو Safari.",
                "This browser cannot encode MP4. Open the studio in a current Chrome or Safari.",
              )
            : t(
                "تعذّر إنشاء الملف. مسودتك موجودة ويمكنك المحاولة مجددًا.",
                "Export failed. Your draft is available to retry.",
              ),
      );
    } finally {
      setBusy(null);
    }
  }
  const title =
    templates.find((v) => v.key === draft.template)?.[draft.ui] ??
    t("تصميم من وصفك", "Designed from your brief");
  const formats: [Format, IconName, string, string][] = [
    ["image", "photo", t("صورة", "Image"), "PNG"],
    ["video", "video", t("فيديو", "Video"), "MP4"],
    ["web", "web", t("صفحة تفاعلية", "Webpage"), "HTML"],
  ];
  return (
    <>
      <header className="mast">
        <div className="mast-inner">
          <div className="brand">
            <span className="brand-mark">
              <Icon name="flower" size={34} />
            </span>
            <span lang="ar">دعوات</span>
            <em lang="en">DAWAT</em>
          </div>
          <nav aria-label={t("القائمة", "Navigation")}>
            <button
              aria-current={tab !== "templates" ? "page" : undefined}
              onClick={() => navigate("brief")}
            >
              {t("الاستوديو", "Studio")}
            </button>
            <button
              aria-current={tab === "templates" ? "page" : undefined}
              onClick={() => navigate("templates")}
            >
              {t("القوالب", "Templates")}
            </button>
            <a href={"/account?lang=" + draft.ui}>{t("حسابي", "My account")}</a>
          </nav>
          <button
            className="language"
            disabled={!!busy}
            onClick={() => {
              const ui = ar ? "en" : "ar";
              update({
                ui,
                ...(draft.sample ? { invitation: {
                  ...draft.invitation, language: ui,
                  facts: templateSample(draft.template, ui),
                } } : {}),
              });
            }}
          >
            <Icon name="globe" size={17} />
            {ar ? "English" : "العربية"}
          </button>
        </div>
      </header>
      <main>
        <div className="intro">
          <div>
            <h1>{t("استوديو الدعوات", "Invitation studio")}</h1>
            <p>
              {t(
                "من وصف بسيط أو قالب تحبّينه، صمّمي دعوة على ذوقك.",
                "Start with a brief or a favourite template. Make the invitation yours.",
              )}
            </p>
          </div>
          <small className="save-state" aria-live="polite">
            <Icon name="save" size={15} />
            {saved === "saved"
              ? t("محفوظة على جهازك", "Saved on this device")
              : saved === "error"
                ? t("تعذّر الحفظ على الجهاز", "Device storage unavailable")
                : t("جارٍ الحفظ…", "Saving…")}
          </small>
        </div>
        <div className="workbench">
          <div className="controls">
            <fieldset disabled={!!busy || !ready} className="panel">
              <div
                className="tabs"
                aria-label={t("أدوات التصميم", "Design tools")}
              >
                {(
                  [
                    ["brief", "pen", t("من وصفك", "From a brief")],
                    ["templates", "grid", t("من قالب", "Templates")],
                    ["text", "save", t("تعديل النص", "Edit text")],
                  ] as [Tab, IconName, string][]
                ).map(([id, icon, label]) => (
                  <button
                    key={id}
                    aria-pressed={tab === id}
                    className={tab === id ? "active" : ""}
                    onClick={() => navigate(id)}
                  >
                    <Icon name={icon} size={16} />
                    {label}
                  </button>
                ))}
              </div>
              <div className="panel-content">
                {tab === "brief" ? (
                  <>
                    <div className="brief-language">
                      <label>
                        {t("لغة الدعوة", "Invitation language")}{" "}
                        <select
                          aria-label={t("لغة الدعوة", "Invitation language")}
                          value={draft.invitation.language}
                          onChange={(e) => language(e.target.value as Language)}
                        >
                          <option value="ar">العربية</option>
                          <option value="en">English</option>
                        </select>
                      </label>
                    </div>
                    <BriefPanel
                      draft={draft}
                      update={update}
                      busy={busy === "design"}
                      onLoadingChange={setLoadingReferences}
                      generate={() => void generate()}
                      services={services}
                      localOnly={localOnly}
                      setLocalOnly={setLocalOnly}
                      illustration={illustration}
                      setIllustration={setIllustration}
                      originalDesign={originalDesign}
                      setOriginalDesign={setOriginalDesign}
                      animateArtwork={animateArtwork}
                      setAnimateArtwork={setAnimateArtwork}
                    />
                    {confirmReplace && (
                      <div className="replace" role="group">
                        <p>
                          {t(
                            "استبدال نص وتصميم هذه المسودة بالتوليد الجديد؟",
                            "Replace this draft’s text and design with a new generation?",
                          )}
                        </p>
                        <button onClick={() => void generate(true)}>
                          {t("استبدال", "Replace draft")}
                        </button>
                        <button onClick={() => setConfirmReplace(false)}>
                          {t("إلغاء", "Cancel")}
                        </button>
                      </div>
                    )}
                  </>
                ) : tab === "templates" ? (
                  <Templates
                    ui={draft.ui}
                    selected={draft.template}
                    choose={choose}
                  />
                ) : (
                  <Editor
                    ui={draft.ui}
                    inv={draft.invitation}
                    onChange={change}
                    onLanguage={language}
                  />
                )}
              </div>
            </fieldset>
            <fieldset className="export-panel" disabled={!!busy || !ready}>
              <legend className="sr">
                {t("صيغة الدعوة", "Invitation format")}
              </legend>
              <h2>{t("صيغة الدعوة", "Invitation format")}</h2>
              <div className="formats">
                {formats.map(([id, icon, label, ext]) => (
                  <label
                    key={id}
                    className={draft.format === id ? "chosen" : ""}
                  >
                    <input
                      type="radio"
                      name="output"
                      checked={draft.format === id}
                      onChange={() => update({ format: id })}
                    />
                    <Icon name={icon} size={20} />
                    <b>{label}</b>
                    <span>{ext}</span>
                  </label>
                ))}
              </div>
              {draft.format === "video" && (
                <VideoSettings
                  libraryOpen={libraryOpen}
                  setLibraryOpen={setLibraryOpen}
                  draft={draft}
                  update={update}
                  reading={busy === "audio"}
                  setReading={(active) => setBusy(active ? "audio" : null)}
                />
              )}
              <div className="download-row">
                <small>
                  {draft.format === "image"
                    ? "1080 × 1920"
                    : draft.format === "video"
                      ? t("١٠٨٠ × ١٩٢٠ · عمودي", "1080 × 1920 · portrait")
                      : t(
                          "ملف مستقل مع الخريطة والتقويم",
                          "Standalone file with map and calendar",
                        )}
                </small>
                <button
                  className="download"
                  onClick={() => void exportInvite()}
                >
                  <Icon name="download" size={17} />
                  {busy === "export"
                    ? draft.format === "video"
                      ? percent + "%"
                      : t("جارٍ التجهيز…", "Preparing…")
                    : t("تحميل الدعوة", "Download invitation")}
                </button>
              </div>
            </fieldset>
            {message && (
              <p className="notice" role="status">
                {message}
              </p>
            )}
            {draft.proof?.provider === "nebius" && (
              <NebiusModelBadge proof={draft.proof} language={draft.ui} />
            )}
            {draft.designProof && (
              <ClaudeDesignDetails proof={draft.designProof} language={draft.ui} />
            )}
            {draft.proof?.provider === "local" && (
              <details className="proof">
                <summary>{t("تفاصيل التوليد المحلي", "Local generation details")}</summary>
                <p dir="ltr">
                  {draft.proof.model} · {draft.proof.latencyMs} ms
                  {draft.proof.tokensPerSec !== null && ` · ${draft.proof.tokensPerSec} tok/s`}
                </p>
              </details>
            )}
            {result && (
              <div className="result">
                {result.format === "video" && (
                  <video controls src={result.url} />
                )}
                <a href={result.url} download={result.name}>
                  {t("تنزيل الملف مرة أخرى", "Download file again")}
                </a>
                {result.format === "web" && (
                  <a href={result.url} target="_blank" rel="noreferrer">
                    {t("فتح صفحة الضيف", "Open guest page")}
                  </a>
                )}
              </div>
            )}
          </div>
          <Preview
            loading={!ready ? t("جارٍ فتح مسودتك…", "Opening your draft…")
              : loadingReferences ? t("جارٍ قراءة صور الإلهام…", "Reading your inspiration images…")
              : busy === "design" ? t("جارٍ تصميم دعوتك…", "Designing your invitation…")
              : busy === "export" ? t("جارٍ تجهيز الملف…", "Preparing your invitation file…")
              : busy === "audio" ? t("جارٍ قراءة الصوت…", "Reading your soundtrack…") : null}
            progress={busy === "export" && draft.format === "video" ? percent : undefined}
            libraryOpen={libraryOpen}
            draft={draft}
            title={title}
            onReview={() => navigate("text")}
            onPalette={() => {
              if (busy) return;
              navigate("text");
              requestAnimationFrame(() =>
                document
                  .querySelector<HTMLInputElement>(".swatch-grid input")
                  ?.focus(),
              );
            }}
          />
        </div>
      </main>
    </>
  );
}
