"use client";
import { useEffect, useRef, useState } from "react";
import {
  initialDraft,
  templates,
  templateSample,
  videoSeconds,
  validDate,
  type Draft,
  type Format,
  type Language,
  type GuestTone,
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
import { supabase } from "../lib/supabase/browser";
import { useInitialLanguage } from "../components/LanguageContext";
type Tab = "brief" | "templates" | "text";
export default function Home() {
  const initialLanguage = useInitialLanguage();
  const [draft, setDraft] = useState(() => {
    const draft = initialDraft();
    draft.ui = initialLanguage;
    draft.invitation.language = initialLanguage;
    draft.invitation.facts = templateSample(draft.template, initialLanguage);
    return draft;
  }),
    [tab, setTab] = useState<Tab>("brief"),
    [ready, setReady] = useState(false),
    [reading, setReading] = useState(false);
  const storageReadable = useRef(false);
  const [saved, setSaved] = useState(""),
    [busy, setBusy] = useState<"design" | "export" | "audio" | null>(null),
    [message, setMessage] = useState(""),
    [percent, setPercent] = useState(0);
  const [services, setServices] = useState<Services>({
      provider: "unavailable",
      nebius: false,
      localAvailable: false,
      vision: false,
      illustration: false,
      designer: false,
    }),
    [illustration, setIllustration] = useState(false),
    [localOnly, setLocalOnly] = useState(false),
    [sponsor, setSponsor] = useState(false),
    [animateArtwork, setAnimateArtwork] = useState(false);
  const [result, setResult] = useState<{
    shareFile: File | null;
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
    const query = new URLSearchParams(location.search);
    const chosen = query.get("lang");
    const ui = chosen === "en" || chosen === "ar" ? chosen : null;
    const initial = initialDraft();
    if (ui) {
      initial.ui = ui;
      initial.invitation.language = ui;
      initial.invitation.facts = templateSample(initial.template, ui);
      setDraft(initial);
    }
    setSponsor(query.get("engine") === "nebius");
    const showOpening = setTimeout(() => setReading(true), 200);
    loadDraft()
      .then(d => {
        if (!alive) return;
        storageReadable.current = true;
        if (d) setDraft({ ...d, ui: ui ?? initialLanguage });
      })
      .catch(() => {
        if (alive) setSaved("error");
      })
      .finally(() => {
        clearTimeout(showOpening);
        if (alive) {
          setReading(false);
          setReady(true);
        }
      });
    fetch("/api/design", { signal: AbortSignal.timeout(10000) })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(x => {
        if (alive) {
          setServices(x);
          setLocalOnly(x.provider === "local" && query.get("engine") !== "nebius");
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
      clearTimeout(showOpening);
    };
  }, []);
  useEffect(() => {
    document.documentElement.lang = ar ? "ar-SA" : "en";
    document.documentElement.dir = ar ? "rtl" : "ltr";
  }, [ar]);
  useEffect(() => {
    if (!ready || !storageReadable.current) return;
    let active = true;
    const showSaving = setTimeout(() => setSaved("saving"), 280);
    saveDraft(draft)
      .then(() => {
        clearTimeout(showSaving);
        if (active) setSaved("saved");
      })
      .catch(() => {
        clearTimeout(showSaving);
        if (active) setSaved("error");
      });
    return () => {
      clearTimeout(showSaving);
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
  const templateWording = draft.template !== null && draft.invitation.facts.wording ===
    templateSample(draft.template, draft.invitation.language, draft.tone).wording;
  function changeTone(tone: GuestTone) {
    const invitation = draft.invitation;
    update({
      tone,
      ...(templateWording ? { invitation: {
        ...invitation, facts: { ...invitation.facts, wording: templateSample(draft.template, invitation.language, tone).wording },
      } } : {}),
    });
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
          ? templateSample(draft.template, language, draft.tone)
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
          ? templateSample(key, draft.invitation.language, draft.tone)
          : draft.invitation.facts,
        artwork: null,
        artworkTransform: undefined,
        artifacts: [],
        foreground: undefined,
        artworkMode: undefined,
      },
    });
    setTab("text");
  }
  function navigate(value: Tab, revealControls = false) {
    if (busy) return;
    setTab(value);
    if (revealControls && matchMedia("(max-width: 820px)").matches) {
      document.querySelector(".controls")?.scrollIntoView({ block: "start" });
    }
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
    if (matchMedia("(max-width: 820px)").matches) {
      document.querySelector(".preview")?.scrollIntoView({
        block: "start",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
    }
    setMessage("");
    setResult(null);
    try {
      const accessToken = (await supabase()?.auth.getSession())?.data.session?.access_token;
      const response = await fetch("/api/design", {
        method: "POST",
        signal: AbortSignal.timeout(295000),
        headers: { "Content-Type": "application/json", ...(accessToken ? { Authorization: "Bearer " + accessToken } : {}) },
        body: JSON.stringify({
          prompt: draft.brief,
          language: draft.invitation.language,
          format: draft.format,
          refs: await Promise.all(draft.references.map(modelReference)),
          tone: draft.tone ?? "plural",
          localOnly,
          ...(sponsor ? { sponsor: true } : {}),
          illustration: !localOnly && illustration,
          originalDesign: !sponsor && !localOnly && services.designer,
          maxArtifacts: 5,
          animateArtwork: !sponsor && !localOnly && illustration && services.provider === "claude" && animateArtwork,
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
        invitation: { ...data.invitation, calendar: draft.invitation.calendar, timeZone: draft.invitation.timeZone },
        proof: data.proof,
        designProof: data.designProof ?? null,
        template: null,
        sample: false,
      });
      setTab("text");
      const allowance = data.allowance ? t(
        " المتبقي اليوم: " + data.allowance.remaining + " تصاميم و" + data.allowance.imagesRemaining + " صور.",
        " Remaining today: " + data.allowance.remaining + " designs and " + data.allowance.imagesRemaining + " images.",
      ) : "";
      setMessage(
        (data.motionWarning
          ? t("جهز التصميم، لكن تعذّر توليد العنصر المتحرك. الخلفية ثابتة.", "The design is ready. Some image layers could not be generated and have been hidden.")
          : data.warning
          ? t(
              "جهز النص والتصميم. تعذّر إنشاء الرسم الإضافي.",
              "Your layout and text are ready. Image generation failed or its daily allowance was reached.",
            )
          : t(
              "مسودتك جاهزة. راجعي الأسماء والتفاصيل قبل التحميل.",
              "Your draft is ready. Review its text and adjust individual objects under Layers.",
            )) + allowance,
      );
    } catch (e) {
      const key = e instanceof Error ? e.message : "";
      if (key === "sign_in") {
        setMessage(t("سجّلي الدخول بحساب مؤكّد لاستخدام التوليد.", "Sign in with a confirmed account to generate your invitation."));
        return;
      }
      if (key === "release_setup") {
        setMessage(t("التوليد بانتظار اكتمال إعداد الخدمة. يمكنك استخدام القوالب.", "Generation is awaiting service setup. You can use the templates."));
        return;
      }
      if (key === "billing") {
        setMessage(sponsor
          ? t("يتطلب التوليد عبر Nebius رصيدًا. يمكنك اختيار قالب الآن.", "Nebius generation needs credit. You can still choose a template.")
          : t("التوليد متوقف مؤقتًا. اختاري قالبًا وعدّلي نصه وألوانه.", "Generation is temporarily unavailable. Choose a template to edit its colours and wording."));
        return;
      }
      setMessage(
        key === "quota"
          ? t(
              "وصلتِ لحد التوليد اليومي. جرّبي غدًا.",
              "Daily generation limit reached. Try again tomorrow.",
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
      const file = new File([blob], name, { type: blob.type });
      setResult({
        shareFile: draft.format !== "web" && navigator.canShare?.({ files: [file] }) ? file : null,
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
              onClick={() => navigate("brief", true)}
            >
              {t("الاستوديو", "Studio")}
            </button>
            <button
              aria-current={tab === "templates" ? "page" : undefined}
              onClick={() => navigate("templates", true)}
            >
              {t("القوالب", "Templates")}
            </button>
            <a href={"/account?lang=" + draft.ui}>{t("دعواتي", "My invitations")}</a>
          </nav>
          <button
            className="language"
            disabled={!!busy || !ready}
            onClick={() => {
              const ui = ar ? "en" : "ar";
              update({
                ui,
                ...(draft.sample ? { invitation: {
                  ...draft.invitation, language: ui,
                  facts: templateSample(draft.template, ui, draft.tone),
                } } : {}),
              });
            }}
          >
            <Icon name="globe" size={17} />
            {ar ? "English" : "العربية"}
          </button>
        </div>
      </header>
      <main className="studio-main">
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
          {saved && <small className="save-state" aria-live="polite">
            <Icon name="save" size={15} />
            {saved === "saved"
              ? t("محفوظة على جهازك", "Saved on this device")
              : saved === "error"
                ? t("تعذّر الحفظ على الجهاز. حمّلي دعوتك قبل المغادرة.", "Device storage unavailable. Download your invitation before leaving.")
                : t("جارٍ الحفظ…", "Saving…")}
          </small>}
        </div>
        <div className="workbench">
          <Preview
            loading={reading ? t("جارٍ فتح مسودتك…", "Opening your draft…")
              : loadingReferences ? t("جارٍ قراءة صور الإلهام…", "Reading your inspiration images…")
              : busy === "design" ? t("جارٍ تصميم دعوتك…", "Designing your invitation…")
              : busy === "export" ? t("جارٍ تجهيز الملف…", "Preparing your invitation file…")
              : busy === "audio" ? t("جارٍ قراءة الصوت…", "Reading your soundtrack…") : null}
            progress={busy === "export" && draft.format === "video" ? percent : undefined}
            libraryOpen={libraryOpen}
            draft={draft}
            title={title}
            onReview={() => navigate("text", true)}
            onPalette={() => {
              if (busy) return;
              navigate("text");
              requestAnimationFrame(() => {
                window.dispatchEvent(new Event("dawat-open-style"));
                document.querySelector(".controls")?.scrollIntoView({ block: "start" });
              });
            }}
          />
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
                    ["text", "save", t("تخصيص", "Customise")],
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
                      onTone={changeTone}
                      generate={() => void generate()}
                      services={services}
                      localOnly={localOnly}
                      setLocalOnly={setLocalOnly}
                      illustration={illustration}
                      setIllustration={setIllustration}
                      sponsor={sponsor}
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
                    applyPersonal={style => {
                      update({ invitation: { ...draft.invitation, ...style }, template: null, proof: null, designProof: null });
                      setTab("text");
                    }}
                  />
                ) : (
                  <Editor
                    ui={draft.ui}
                    format={draft.format}
                    inv={draft.invitation}
                    onChange={change}
                    onLanguage={language}
                    tone={draft.tone ?? "plural"}
                    onTone={templateWording && draft.invitation.language === "ar" ? changeTone : undefined}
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
              {draft.format === "web" && ready && !busy && <a className="guest-management" href={"/account?lang=" + draft.ui}>
                {t("رابط واتساب وردود الضيوف", "WhatsApp link and guest replies")}
              </a>}
            </fieldset>
            {message && (
              <p className="notice" role="status">
                {message}
              </p>
            )}
            {(sponsor || services.provider === "nebius") && draft.proof?.provider === "nebius" && (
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
                {result.shareFile && <button type="button" className="primary" onClick={async () => {
                  const file = result.shareFile;
                  if (!file) return;
                  try {
                    await navigator.share({ files: [file] });
                  } catch (error) {
                    if (!(error instanceof DOMException && error.name === "AbortError"))
                      setMessage(t("تعذّرت المشاركة. يمكنك إرسال الملف الذي حمّلته.", "Sharing was unavailable. You can send the downloaded file."));
                  }
                }}>{t("مشاركة الملف", "Share file")}</button>}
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

        </div>
      </main>
    </>
  );
}
