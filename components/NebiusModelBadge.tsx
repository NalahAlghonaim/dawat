import type { Language, Proof } from "../lib/invitation";

export function NebiusModelBadge({ proof, language }: { proof: Proof; language: Language }) {
  const ar = language === "ar";
  return (
    <section className="proof model-badge" aria-label={ar ? "بيانات توليد الدعوة" : "Invitation generation metrics"}>
      <strong dir="ltr">Nebius Token Factory</strong>
      <bdi>{proof.model}</bdi>
      <span dir="ltr">
        {proof.latencyMs} ms · {proof.tokensPerSec === null ? "—" : proof.tokensPerSec} tok/s
      </span>
      {proof.completionTokens !== undefined && (
        <span>{proof.completionTokens} {ar ? "رمز إخراج" : "output tokens"}</span>
      )}
    </section>
  );
}
