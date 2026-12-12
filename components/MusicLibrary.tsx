import { useEffect, useRef, useState } from "react";
import type { Draft } from "../lib/invitation";
import {
  music,
  occasions,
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
  const title = draft.invitation.facts.title;
  const [category, setCategory] = useState<Occasion>(
    applied?.occasion ??
      (/graduation|تخرّ?ج/i.test(title)
        ? "graduation"
        : /engagement|خطوب|مِ?لكة/i.test(title)
          ? "engagement"
          : "wedding"),
  );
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
          "اسمعي المقطع، ثم اختاريه لدعوتك.",
          "Listen to a track, then choose it for your invitation.",
        )}
      </p>
      <div
        className="occasion-switch"
        role="group"
        aria-label={t("المناسبة", "Occasion")}
      >
        {occasions.map((o) => (
          <button
            type="button"
            key={o.id}
            aria-pressed={o.id === category}
            onClick={() => {
              controller.current?.stop();
              setCategory(o.id);
            }}
          >
            {o[ui]}
          </button>
        ))}
      </div>
      <ul className="music-list">
        {music
          .filter((x) => x.occasion === category)
          .map((track) => (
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
              <div>
                <strong>{track[ui]}</strong>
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
      {audition.status === "error" && (
        <p role="alert">
          {t(
            "تعذّر تشغيل المقطع. جرّبي مرة ثانية.",
            "The preview could not play. Try again.",
          )}
        </p>
      )}
      <audio ref={player} preload="none" />
    </dialog>
  );
}
