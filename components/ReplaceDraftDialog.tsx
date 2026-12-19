import { useEffect, useRef } from "react";
import type { Language } from "../lib/invitation";
import { Icon } from "./Icon";

export function ReplaceDraftDialog({ language, confirm, cancel }: { language: Language; confirm: () => void; cancel: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const ar = language === "ar";
  useEffect(() => { const dialog = ref.current!; dialog.showModal(); return () => dialog.close(); }, []);
  return <dialog ref={ref} className="replace-draft-dialog" aria-labelledby="replace-title" aria-describedby="replace-description" onCancel={cancel}>
    <span className="replace-symbol"><Icon name="pen" size={26} /></span>
    <h2 id="replace-title">{ar ? "نبدّل مسودتك الحالية بتصميم جديد؟" : "Delete and replace the current draft?"}</h2>
    <p id="replace-description">{ar ? "عند جاهزية التصميم الجديد، ستُحذف المسودة المفتوحة وتعديلاتها من هذا الجهاز ويحلّ التصميم الجديد مكانها. احفظوها في حسابكم أولًا إذا تبغون الاحتفاظ بها. الدعوات المحفوظة في حسابكم لا تُحذف." : "When the new design is ready, it will replace this device’s current draft and its edits. Save it to your account first if you want to keep it. Invitations already saved to your account won’t be deleted."}</p>
    <p className="inspector-hint">{ar ? "ولو ما ضبط التصميم، مسودتك الحالية تبقى محفوظة." : "If generation fails, your current draft stays intact."}</p>
    <div className="replace-actions"><button autoFocus type="button" onClick={cancel}>{ar ? "الاحتفاظ بالمسودة" : "Keep current draft"}</button><button type="button" className="primary" onClick={confirm}>{ar ? "صمّموا دعوة جديدة" : "Replace draft and generate"}</button></div>
  </dialog>;
}
