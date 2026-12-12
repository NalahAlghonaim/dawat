import type { Draft, Soundtrack } from "./invitation";

type RecordedSound = { kind: "upload"; name: string; clip: string };
type CloudDraft = Omit<Draft, "soundtrack"> & { soundtrack?: Exclude<Soundtrack, { kind: "upload" }> | RecordedSound };

export async function packCloudDraft(draft: Draft): Promise<CloudDraft> {
  const { soundtrack, ...rest } = draft;
  const sound = soundtrack?.kind === "upload" ? {
    kind: "upload" as const, name: soundtrack.name, clip: await toDataUrl(soundtrack.clip),
  } : soundtrack;
  const payload = { ...rest, soundtrack: sound };
  if (new Blob([JSON.stringify(payload)]).size > 11_900_000) throw Error("draft-size");
  return payload;
}

function toDataUrl(clip: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(Error("audio"));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(clip);
  });
}

export function unpackCloudDraft(payload: CloudDraft): Draft {
  if (payload?.version !== 1) throw Error("draft");
  const { soundtrack, ...rest } = payload;
  if (soundtrack?.kind !== "upload") return { ...rest, soundtrack };
  const base64 = typeof soundtrack.clip === "string" && /^data:audio\/wav;base64,([\w+/=]+)$/.exec(soundtrack.clip);
  if (!base64) return { ...rest, soundtrack: { kind: "silent" } };
  const binary = atob(base64[1]);
  const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
  return { ...rest, soundtrack: { ...soundtrack, clip: new Blob([bytes], { type: "audio/wav" }) } };
}
