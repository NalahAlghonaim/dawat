import { useEffect, useRef, useState } from "react";
import type { Draft } from "../lib/invitation";
import {
  music,
  occasions,
  moods,
  normaliseMusicSearch,
  searchableTrack,
  type Mood,
  selectedTrack,
  trackUrl,
  type Occasion,
} from "../lib/music";
import { Icon } from "./Icon";
import { AuditionController, idleAudition } from "../lib/audition";

function clock(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
}

export function MusicLibrary({
  draft,
  choose,
  close,
}: {
  draft: Draft;
  choose: (id: string) => void;
  close: () => void;
}) {
  const { ui } = draft;
  const t = (ar: string, en: string) => (ui === "ar" ? ar : en);
  const applied = selectedTrack(draft.soundtrack);
  const [category, setCategory] = useState<Occasion | "all">("all");
  const [mood, setMood] = useState<Mood | "all">("all");
  const [search, setSearch] = useState("");
  const terms = normaliseMusicSearch(search).split(/\s+/).filter(Boolean);
  const tracks = music.filter(track =>
    (category === "all" || track.occasions.includes(category)) &&
    (mood === "all" || track.moods.includes(mood)) &&
    terms.every(term => normaliseMusicSearch(searchableTrack(track)).includes(term)),
  ).sort((a, b) => Number(b.id === applied?.id) - Number(a.id === applied?.id));
  const [audition, setAudition] = useState(idleAudition);
  const playing = audition.status === "playing" || audition.status === "loading"
    ? audition.trackId : null;
  const player = useRef<HTMLAudioElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const controller = useRef<AuditionController | null>(null);
  useEffect(() => {
    const modal = dialog.current!;
    const session = new AuditionController(player.current!, setAudition);
    controller.current = session;
    modal.showModal();
    return () => {
      controller.current = null;
      session.destroy();
      modal.close();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className="music-dialog"
      aria-labelledby="library-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) {
          const box = dialog.current.getBoundingClientRect();
          if (
            e.clientX < box.left ||
            e.clientX > box.right ||
            e.clientY < box.top ||
            e.clientY > box.bottom
          )
            close();
        }
      }}
    >
      <div className="music-heading">
        <h2 id="library-title">{t("مكتبة الموسيقى", "Music library")}</h2>
        <button
          type="button"
          onClick={close}
          aria-label={t("إغلاق المكتبة", "Close music library")}
        >
          <Icon name="close" />
        </button>
      </div>
      <p>
        {t(
          "اسمعوا المقطع، ثم اختاروه لدعوتك.",
          "Listen to a track, then choose it for your invitation.",
        )}
      </p>
      <label className="music-search">
        {t("ابحثوا عن إحساس أو لحن", "Find a mood or a track")}
        <input type="search" value={search} placeholder={t("مبهج، رومانسي، فانكي…", "Happy, funky, romantic…")}
          onChange={event => { controller.current?.stop(); setSearch(event.target.value); }} />
      </label>
      <div className="music-filters">
        <label>{t("المناسبة", "Occasion")}<select value={category} onChange={event => {
          controller.current?.stop(); setCategory(event.target.value as Occasion | "all");
        }}><option value="all">{t("كل المناسبات", "All occasions")}</option>
          {occasions.map(occasion => <option key={occasion.id} value={occasion.id}>{occasion[ui]}</option>)}
        </select></label>
        <label>{t("الإحساس", "Mood")}<select value={mood} onChange={event => {
          controller.current?.stop(); setMood(event.target.value as Mood | "all");
        }}><option value="all">{t("كل الأجواء", "All moods")}</option>
          {moods.map(item => <option key={item.id} value={item.id}>{item[ui]}</option>)}
        </select></label>
      </div>
      <p role="status">{tracks.length.toLocaleString(ui === "ar" ? "ar-SA" : "en")} {t("مقطع متاح · معاينات قصيرة ومجانية للاستخدام", "tracks · short previews, free to use")}</p>
      <ul className="music-list">
        {tracks.map((track) => (
            <li key={track.id}>
              <button
                type="button"
                className="listen"
                aria-label={
                  (playing === track.id
                    ? t("إيقاف مؤقت ", "Pause ")
                    : t("سماع ", "Preview ")) + track[ui]
                }
                aria-pressed={playing === track.id}
                onClick={() => void controller.current?.toggle(track.id, trackUrl(track))}
              >
                <Icon
                  name={playing === track.id ? "pause" : "play"}
                  size={17}
                />
              </button>
              <div className="track-details">
                <strong>{track[ui]}</strong>
                <p>{track.description[ui]}</p>
                <span className="track-moods">{moods.filter(m => track.moods.includes(m.id)).map(m => m[ui]).join(" · ")}</span>
                <small>
                  <bdi>{track.artist}</bdi> ·{" "}
                  <a href={track.source} rel="noreferrer" target="_blank">
                    CC0
                  </a>
                </small>
              </div>
              <button
                type="button"
                className="use-track"
                aria-label={t("اختيار ", "Use ") + track[ui]}
                onClick={() => {
                  controller.current?.stop();
                  choose(track.id);
                }}
              >
                {applied?.id === track.id
                  ? t("مُختار", "Selected")
                  : t("اختيار", "Use")}
              </button>
              {audition.trackId === track.id && audition.duration > 0 && (
                <div className="audition-timeline">
                  <input type="range" min={0} max={audition.duration} step={0.1}
                    value={Math.min(audition.elapsed, audition.duration)}
                    aria-label={t("موضع المعاينة", "Preview position")}
                    aria-valuetext={clock(audition.elapsed)}
                    onChange={(event) => controller.current?.seek(event.currentTarget.valueAsNumber)}
                  />
                  <small dir="ltr">{clock(audition.elapsed)} / {clock(audition.duration)}</small>
                </div>
              )}
            </li>
          ))}
      </ul>
      {!tracks.length && <div className="music-empty"><p>{t("لا توجد نتائج. جرّبوا إحساسًا آخر أو أزيلوا التصفية.", "No matches. Try another mood or clear the filters.")}</p>
        <button type="button" onClick={() => { setCategory("all"); setMood("all"); setSearch(""); }}>{t("عرض الكل", "Show all tracks")}</button></div>}
      {audition.status === "error" && (
        <p role="alert">
          {t(
            "المقطع ما اشتغل. جرّبوا مرة ثانية.",
            "The preview could not play. Try again.",
          )}
        </p>
      )}
      <audio ref={player} preload="none" />
    </dialog>
  );
}
