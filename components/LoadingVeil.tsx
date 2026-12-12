import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import type { Language } from "../lib/invitation";

export function LoadingVeil({
  label,
  language,
  progress,
}: {
  label: string;
  language: Language;
  progress?: number;
}) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const start = Date.now();
    setElapsed(0);
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [label]);
  return (
    <div className="loading-veil">
      <div className="loading-brand" aria-hidden="true"><Icon name="flower" size={58} /></div>
      <p role="status" aria-live="polite">{label}</p>
      <span className="loading-elapsed" aria-hidden="true" dir="ltr">
        {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}
      </span>
      {progress !== undefined && (
        <div className="loading-progress" role="progressbar"
          aria-label={language === "ar" ? "تجهيز الملف" : "Preparing your file"}
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
          <span style={{ width: progress + "%" }} />
        </div>
      )}
    </div>
  );
}
