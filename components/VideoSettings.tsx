import { useRef, useState } from "react";
import { videoDurations, videoSeconds, type Draft } from "../lib/invitation";
import { selectedTrack } from "../lib/music";
import { MusicLibrary } from "./MusicLibrary";
import { importSound } from "../lib/sound";

export function VideoSettings({
  draft,
  update,
  setReading,
  reading,
  libraryOpen,
  setLibraryOpen,
}: {
  draft: Draft;
  update: (patch: Partial<Draft>) => void;
  setReading: (active: boolean) => void;
  reading: boolean;
  libraryOpen: boolean;
  setLibraryOpen: (open: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const importing = useRef(false);
  const ar = draft.ui === "ar";
  const t = (a: string, e: string) => (ar ? a : e);
  const sound = draft.soundtrack;
  const track = selectedTrack(sound);
  async function read(file?: File) {
    if (!file || importing.current || input.current?.matches(":disabled"))
      return;
    importing.current = true;
    setReading(true);
    setError("");
    try {
      update({ soundtrack: await importSound(file), musicSelection: "manual" });
    } catch (e) {
      setError(
        e instanceof Error && e.message === "no-audio"
          ? t(
              "الملف ما فيه صوت. اختاروا ملف ثاني.",
              "This file has no audio track. Choose one with sound.",
            )
          : t(
              "ما قدرنا نقرأ الصوت. جرّبوا ملف MP3 أو WAV أو MP4.",
              "Could not read the audio. Try an MP3, WAV or MP4 with a supported audio track.",
            ),
      );
    } finally {
      importing.current = false;
      if (input.current) input.current.value = "";
      setReading(false);
    }
  }
  return (
    <section
      className="video-settings"
      aria-label={draft.format === "video" ? t("إعدادات الفيديو والصوت", "Video and sound settings") : t("إعدادات الصوت", "Sound settings")}
    >
      <label className="check-label"><input type="checkbox" checked={draft.musicSelection !== "manual" && sound?.kind !== "upload"}
        onChange={event => update({ musicSelection: event.target.checked ? "auto" : "manual" })} />
        {t("اختيار الموسيقى تلقائيًا مع التصميم القادم", "Let the next design choose matching music")}
      </label>
      <div className="video-selects">
        {draft.format === "video" && <label>
          {t("مدّة الفيديو", "Video length")}
          <select
            aria-label={t("مدّة الفيديو", "Video length")}
            value={videoSeconds(draft.videoSeconds)}
            onChange={(e) => update({ videoSeconds: Number(e.target.value) })}
          >
            {videoDurations.map((n) => (
              <option value={n} key={n}>
                {n.toLocaleString(ar ? "ar-SA-u-nu-arab" : "en")}{" "}
                {t(n === 10 ? "ثوانٍ" : "ثانية", "seconds")}
              </option>
            ))}
          </select>
        </label>}
        <label>
          {t("الصوت", "Soundtrack")}
          <select
            aria-label={t("الصوت", "Soundtrack")}
            value={track ? "library" : (sound?.kind ?? "silent")}
            onChange={(e) => {
              setError("");
              if (e.target.value === "library") setLibraryOpen(true);
              else if (e.target.value === "upload") input.current?.click();
              else
                update({
                  soundtrack: { kind: "silent" },
                  musicSelection: "manual",
                });
            }}
          >
            <option value="silent">{t("بدون صوت", "Silent")}</option>
            <option value="library">
              {track?.[draft.ui] ??
                t("من مكتبة الموسيقى…", "From the music library…")}
            </option>
            <option value="upload">
              {sound?.kind === "upload"
                ? sound.name
                : t("من جهازي…", "From my device…")}
            </option>
          </select>
        </label>
      </div>
      <button
        type="button"
        className="library-trigger"
        onClick={() => setLibraryOpen(true)}
      >
        {t("تصفّحوا مكتبة الموسيقى", "Browse music library")}{" "}
        <span aria-hidden="true">♫</span>
      </button>
      {libraryOpen && (
        <MusicLibrary
          draft={draft}
          close={() => setLibraryOpen(false)}
          choose={(id) => {
            update({ soundtrack: { kind: "library", id }, musicSelection: "manual" });
            setLibraryOpen(false);
          }}
        />
      )}
      <input
        type="file"
        ref={input}
        hidden
        accept="audio/*,video/mp4,.mp4,.m4a,.mov,.webm"
        onChange={(e) => void read(e.target.files?.[0])}
      />
      <button
        type="button"
        className={"sound-drop" + (dragging ? " dragging" : "")}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void read(e.dataTransfer.files[0]);
        }}
        onClick={() => input.current?.click()}
      >
        {reading
          ? t("نجهّز الصوت…", "Preparing audio…")
          : t(
              "اسحبوا ملف صوت أو فيديو MP4 هنا، أو اختاروه من جهازك",
              "Drop audio or an MP4 here, or choose a file",
            )}
      </button>
      <small>
        {t(
          "نستخدم الصوت من بداية الملف حتى نهاية الدعوة.",
          "The invitation uses the audio from the start of your file.",
        )}
      </small>
      {error && <small role="alert">{error}</small>}
    </section>
  );
}
