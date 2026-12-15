import type { Language } from "./invitation";

// Magic fields. Hosts type {first_name} and each guest's personal link fills in their own name.
export const mergeFields = ["first_name", "last_name", "name"] as const;
export type MergeField = (typeof mergeFields)[number];
export type MergeValues = Record<MergeField, string>;

export const mergeLabels: Record<MergeField, [string, string]> = {
  first_name: ["الاسم الأول", "First name"],
  last_name: ["اسم العائلة", "Last name"],
  name: ["الاسم كامل", "Full name"],
};

const pattern = /\{(first_name|last_name|name)\}/g;

export function hasMerge(text: string | undefined) {
  return !!text && /\{(first_name|last_name|name)\}/.test(text);
}

export function fillMerge(text: string, values: MergeValues) {
  return text.replace(pattern, (_all, field: MergeField) => values[field]);
}

export function defaultFallback(language: Language) {
  return language === "ar" ? "ضيفنا الغالي" : "friend";
}

// What a card says when nobody's name is known, such as on the shared link or a downloaded file.
export function fallbackGuest(language: Language, fallback?: string): MergeValues {
  const word = (fallback ?? "").trim() || defaultFallback(language);
  return { first_name: word, last_name: "", name: word };
}

export function sampleGuest(language: Language): MergeValues {
  return language === "ar"
    ? { first_name: "سارة", last_name: "العتيبي", name: "سارة العتيبي" }
    : { first_name: "Sara", last_name: "Ahmed", name: "Sara Ahmed" };
}

export function guestValues(guest: { first_name?: string | null; last_name?: string | null; name?: string | null }, fallback: MergeValues): MergeValues {
  const name = (guest.name ?? "").trim() || [guest.first_name, guest.last_name].filter(Boolean).join(" ").trim();
  const first = (guest.first_name ?? "").trim() || name.split(/\s+/)[0] || "";
  return {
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
export function personalise(html: string, values: Partial<MergeValues> & { addressee?: string }) {
  return html.replace(/<span class="merge-field" data-field="(first_name|last_name|name|addressee)">[^<]*<\/span>/g, (tag, field: keyof typeof values) => {
    const value = values[field];
    return value === undefined ? tag : '<span class="merge-field" data-field="' + field + '">' + escapeHtml(value) + "</span>";
  });
}
