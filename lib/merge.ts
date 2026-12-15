import type { Language } from "./invitation";

// Magic fields. Hosts type {first_name} and each guest's personal link fills in their own name.
export const mergeFields = ["prefix", "first_name", "last_name", "name"] as const;
export type MergeField = (typeof mergeFields)[number];
export type MergeValues = Record<MergeField, string>;

export const mergeLabels: Record<MergeField, [string, string]> = {
  prefix: ["اللقب", "Title"],
  first_name: ["الاسم الأول", "First name"],
  last_name: ["اسم العائلة", "Last name"],
  name: ["الاسم كامل", "Full name"],
};

const pattern = /\{(prefix|first_name|last_name|name)\}/g;

export function hasMerge(text: string | undefined) {
  return !!text && /\{(prefix|first_name|last_name|name)\}/.test(text);
}

// A field the guest has no value for leaves nothing behind: no gap, and no space before a comma.
export function fillMerge(text: string, values: MergeValues) {
  return text.split("\n").map(line => {
    if (!pattern.test(line)) return line;
    pattern.lastIndex = 0;
    return line.replace(pattern, (_all, field: MergeField) => values[field] ?? "")
      .replace(/[ \t]{2,}/g, " ").replace(/[ \t]+([,،.!?؟:;])/g, "$1").replace(/^[ \t]*[,،][ \t]*/, "").trim();
  }).join("\n");
}

export function defaultFallback(language: Language) {
  return language === "ar" ? "ضيفنا الغالي" : "friend";
}

// What a card says when nobody's name is known, such as on the shared link or a downloaded file.
export function fallbackGuest(language: Language, fallback?: string): MergeValues {
  const word = (fallback ?? "").trim() || defaultFallback(language);
  return { prefix: "", first_name: word, last_name: "", name: word };
}

export function sampleGuest(language: Language): MergeValues {
  return language === "ar"
    ? { prefix: "الأستاذة", first_name: "سارة", last_name: "العتيبي", name: "سارة العتيبي" }
    : { prefix: "Dr", first_name: "Sara", last_name: "Ahmed", name: "Sara Ahmed" };
}

export const noFallback: MergeValues = { prefix: "", first_name: "", last_name: "", name: "" };

export function guestValues(guest: { prefix?: string | null; first_name?: string | null; last_name?: string | null; name?: string | null }, fallback: MergeValues = noFallback): MergeValues {
  const name = (guest.name ?? "").trim() || [guest.first_name, guest.last_name].filter(Boolean).join(" ").trim();
  const first = (guest.first_name ?? "").trim() || name.split(/\s+/)[0] || "";
  return {
    prefix: (guest.prefix ?? "").trim(),
    first_name: first || fallback.first_name,
    last_name: (guest.last_name ?? "").trim(),
    name: name || fallback.name,
  };
}

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

// Guest page markup: magic fields become spans the server fills per guest.
export function mergeMarkup(text: string, fallback: MergeValues) {
  let out = "", last = 0;
  for (const match of text.matchAll(pattern)) {
    out += escapeHtml(text.slice(last, match.index));
    const field = match[1] as MergeField;
    out += '<span class="merge-field" data-field="' + field + '">' + escapeHtml(fallback[field]) + "</span>";
    last = match.index! + match[0].length;
  }
  return out + escapeHtml(text.slice(last));
}

// Server side: put a guest's own name into every magic field of a stored guest page.
// A field with no value is removed with the space before it, so "Dear {prefix} {first_name}" never shows a gap.
export function personalise(html: string, values: Partial<MergeValues> & { addressee?: string }) {
  return html.replace(/( ?)<span class="merge-field" data-field="(prefix|first_name|last_name|name|addressee)">[^<]*<\/span>/g, (tag, space: string, field: keyof typeof values) => {
    const value = values[field];
    if (value === undefined) return tag;
    return (value ? space : "") + '<span class="merge-field" data-field="' + field + '">' + escapeHtml(value) + "</span>";
  });
}
