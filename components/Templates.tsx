import { useEffect, useRef, useState } from "react";
import { templateSample, templates, type Language } from "../lib/invitation";
import { drawFrame, makeLayers } from "../lib/render";
import { Icon } from "./Icon";

function TemplateCard({
  template,
  ui,
  chosen,
  choose,
}: {
  template: (typeof templates)[number];
  ui: Language;
  chosen: boolean;
  choose: (id: string) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let active = true;
    const invitation = {
      language: ui,
      facts: templateSample(template.key, ui),
      design: template.design,
      artwork: null,
    };
    makeLayers(invitation, 324)
      .then((layers) => {
        if (active && canvas.current) drawFrame(canvas.current, layers);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [template, ui]);
  return (
    <button
      className={"template" + (chosen ? " selected" : "")}
      aria-pressed={chosen}
      onClick={() => choose(template.key)}
    >
      <div
        className="template-mount"
        style={{
          backgroundColor: `color-mix(in srgb, ${template.design.accent} 22%, #f5f0e9)`,
        }}
      >
        <canvas
          width="324"
          height="576"
          aria-hidden="true"
          ref={canvas}
          style={{ background: template.design.paper }}
        />
      </div>
      <span>
        {template[ui]} {chosen && <Icon name="check" size={15} />}
      </span>
    </button>
  );
}
export function Templates({
  ui,
  selected,
  choose,
}: {
  ui: Language;
  selected: string | null;
  choose: (id: string) => void;
}) {
  const [occasion, setOccasion] = useState("all");
  const groups = [
    ["all", "الكل", "All"], ["wedding", "زفاف", "Wedding"], ["engagement", "ملكة", "Engagement"], ["simple", "بسيط", "Minimal"], ["graduation", "تخرج", "Graduation"],
    ["birthday", "ميلاد", "Birthday"], ["eid", "عيد", "Eid"], ["dinner", "عشاء", "Dinner"],
    ["baby", "مولود", "Baby"], ["launch", "افتتاح", "Launch"],
  ];
  const membership: Record<string, string[]> = {
    wedding: ["najd", "layl", "ward", "milkah", "ivory", "jasmine"],
    graduation: ["grad", "graduation"],
    engagement: ["milkah", "ward", "jasmine"],
    simple: ["ivory", "graduation", "dinner", "launch"],
  };
  const shown = templates.filter(template => occasion === "all" || (membership[occasion] ?? [occasion]).includes(template.key));
  return (
    <div>
      <h2>{ui === "ar" ? "مجموعة القوالب" : "Template collection"}</h2>
      <p className="help">
        {ui === "ar"
          ? "اختاري التصميم، ثم عدّلي ألوانه وكلماته."
          : "Pick a design and edit its colours and wording."}
      </p>
      <div className="template-filters" role="group" aria-label={ui === "ar" ? "المناسبة" : "Occasion"}>
        {groups.map(([key, ar, en]) => <button key={key} aria-pressed={occasion === key} onClick={() => setOccasion(key)}>{ui === "ar" ? ar : en}</button>)}
      </div>
      <div className="template-grid">
        {shown.map((template) => (
          <TemplateCard
            key={template.key}
            template={template}
            ui={ui}
            chosen={template.key === selected}
            choose={choose}
          />
        ))}
      </div>
    </div>
  );
}
