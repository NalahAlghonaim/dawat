import type { GuestTone, Language } from "../lib/invitation";

export function TonePicker({ ui, tone, onChange }: {
  ui: Language;
  tone: GuestTone;
  onChange: (tone: GuestTone) => void;
}) {
  const ar = ui === "ar";
  return <label className="tone-picker">
    {ar ? "صيغة مخاطبة الضيف" : "Address the invitation to"}
    <select value={tone} onChange={event => onChange(event.target.value as GuestTone)}>
      <option value="plural">{ar ? "الجمع · ندعوكم" : "A group · plural"}</option>
      <option value="feminine">{ar ? "المؤنث · ندعوكِ" : "One woman · feminine"}</option>
      <option value="masculine">{ar ? "المذكر · ندعوكَ" : "One man · masculine"}</option>
    </select>
  </label>;
}
