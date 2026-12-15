// Reads a guest list from a CSV file or cells pasted from a spreadsheet, and guesses what each column holds.

export const roles = ["full_name", "prefix", "first_name", "last_name", "email", "phone", "plus_ones", "ignore"] as const;
export type Role = (typeof roles)[number];

export const roleLabels: Record<Role, [string, string]> = {
  full_name: ["الاسم كامل", "Full name"],
  prefix: ["اللقب", "Title, like Dr"],
  first_name: ["الاسم الأول", "First name"],
  last_name: ["اسم العائلة", "Last name"],
  email: ["الإيميل", "Email"],
  phone: ["رقم الجوال", "Phone number"],
  plus_ones: ["عدد المرافقين", "Plus-ones allowed"],
  ignore: ["لا تستخدمه", "Don't use"],
};

export const countries = [
  ["966", "السعودية", "Saudi Arabia"], ["971", "الإمارات", "UAE"], ["965", "الكويت", "Kuwait"], ["974", "قطر", "Qatar"],
  ["973", "البحرين", "Bahrain"], ["968", "عُمان", "Oman"], ["962", "الأردن", "Jordan"], ["20", "مصر", "Egypt"],
  ["44", "المملكة المتحدة", "United Kingdom"], ["1", "أمريكا وكندا", "US and Canada"],
] as const;

export type GuestDraft = {
  prefix: string | null; full_name: string; first_name: string | null; last_name: string | null;
  email: string | null; phone: string | null; allowed_plus_ones: number | null;
};
export type Skipped = { row: number; reason: "name" | "duplicate" };
export type GuestKey = { full_name: string; email: string | null; phone: string | null };

const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;
const digitsOnly = (value: string) => value
  .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x660))
  .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x6f0));

export function parseTable(text: string): string[][] {
  const clean = text.replace(/^﻿/, "");
  const firstLine = clean.split(/\r?\n/).find(line => line.trim()) ?? "";
  const delimiter = ["\t", ",", ";", "|"].map(d => [d, firstLine.split(d).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (quoted) {
      if (ch === '"' && clean[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && !cell.trim()) { quoted = true; cell = ""; }
    else if (ch === delimiter) { row.push(cell.trim()); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && clean[i + 1] === "\n") i++;
      row.push(cell.trim()); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  row.push(cell.trim()); rows.push(row);
  return rows.filter(r => r.some(c => c)).slice(0, 5001);
}

export function looksLikeEmail(value: string) {
  return emailPattern.test(value.trim());
}
export function looksLikePhone(value: string) {
  const digits = digitsOnly(value).replace(/[\s().\-]/g, "");
  return /^\+?\d{7,15}$/.test(digits);
}

const headerWords: [Role, RegExp][] = [
  ["email", /e-?mail|بريد|ايميل|إيميل|الايميل|الإيميل/i],
  ["phone", /phone|mobile|cell|whats|tel\b|number|جوال|الجوال|هاتف|رقم|واتس|موبايل/i],
  ["prefix", /^(title|prefix|salutation|honorific|اللقب|لقب|الصفة)$/i],
  ["first_name", /first|given|forename|الاسم الأول|الاول|الأول/i],
  ["last_name", /last|surname|family|العائلة|اللقب|الكنية/i],
  ["plus_ones", /plus|companion|party|seats|مرافق|المرافقين|عدد/i],
  ["full_name", /name|guest|اسم|الاسم|ضيف|المدعو/i],
];

export function hasHeader(rows: string[][]) {
  const first = rows[0] ?? [];
  if (first.some(cell => looksLikeEmail(cell) || looksLikePhone(cell))) return false;
  return first.some(cell => headerWords.some(([, words]) => words.test(cell))) || rows.length > 1 && (rows[1] ?? []).some(cell => looksLikeEmail(cell) || looksLikePhone(cell));
}

export function guessRoles(rows: string[][], header: boolean): Role[] {
  const width = Math.max(...rows.map(r => r.length));
  const body = rows.slice(header ? 1 : 0, 60);
  const used = new Set<Role>();
  const guesses: Role[] = [];
  for (let col = 0; col < width; col++) {
    const values = body.map(r => r[col] ?? "").filter(Boolean);
    const share = (test: (v: string) => boolean) => values.length ? values.filter(test).length / values.length : 0;
    const title = header ? rows[0][col] ?? "" : "";
    let role: Role = "ignore";
    if (share(looksLikeEmail) >= .6) role = "email";
    else if (share(looksLikePhone) >= .6 && !(share(v => /^\d{1,2}$/.test(v)) >= .6)) role = "phone";
    else if (title) role = headerWords.find(([, words]) => words.test(title))?.[0] ?? "ignore";
    if (role === "plus_ones" && share(v => /^\d{1,2}$/.test(digitsOnly(v))) < .6) role = "ignore";
    if (role === "ignore" && !title && share(v => /\p{L}/u.test(v) && !/\d/.test(v)) >= .8) role = "full_name";
    if (role !== "ignore" && used.has(role)) role = "ignore";
    if (role !== "ignore") used.add(role);
    guesses.push(role);
  }
  if (used.has("full_name") && (used.has("first_name") || used.has("last_name"))) {
    // A separate first or last name wins over a general name column only when the header says so.
    return guesses;
  }
  return guesses;
}

export function normalisePhone(raw: string, country: string) {
  let value = digitsOnly(raw).replace(/[\s().\-]/g, "");
  if (!value) return null;
  if (value.startsWith("00")) value = "+" + value.slice(2);
  if (!value.startsWith("+")) {
    if (value.startsWith("0")) value = "+" + country + value.replace(/^0+/, "");
    else if (country === "966" && /^5\d{8}$/.test(value)) value = "+966" + value;
    else if (value.length >= 11) value = "+" + value;
    else value = "+" + country + value;
  }
  return /^\+[1-9]\d{6,14}$/.test(value) ? value : null;
}

export const nameKey = (name: string) => name.normalize("NFKC").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة\b/g, "ه").replace(/\s+/g, " ").trim().toLowerCase();

// The same person: the same name with the same email or number, or the same name with no contact at all.
// Different names may share one family number or email, so those stay separate people.
export function personKeys(g: GuestKey) {
  const name = nameKey(g.full_name);
  const keys = [g.email && name + "|" + g.email.toLowerCase(), g.phone && name + "|" + g.phone].filter((key): key is string => !!key);
  return keys.length ? keys : [name + "|"];
}

export function buildGuests(rows: string[][], header: boolean, map: Role[], country: string, existing: GuestKey[] = []) {
  const guests: GuestDraft[] = [];
  const skipped: Skipped[] = [];
  const seen = new Set<string>();
  existing.forEach(g => personKeys(g).forEach(key => seen.add(key)));
  const column = (role: Role) => map.indexOf(role);
  rows.slice(header ? 1 : 0).forEach((row, index) => {
    const get = (role: Role) => column(role) >= 0 ? (row[column(role)] ?? "").trim() : "";
    const first = get("first_name"), last = get("last_name");
    const full = (get("full_name") || [first, last].filter(Boolean).join(" ")).replace(/\s+/g, " ").slice(0, 160);
    const line = index + (header ? 2 : 1);
    if (!full) { skipped.push({ row: line, reason: "name" }); return; }
    const emailRaw = get("email").toLowerCase();
    const email = looksLikeEmail(emailRaw) ? emailRaw : null;
    const phone = get("phone") ? normalisePhone(get("phone"), country) : null;
    const own = personKeys({ full_name: full, email, phone });
    if (own.some(key => seen.has(key))) { skipped.push({ row: line, reason: "duplicate" }); return; }
    own.forEach(key => seen.add(key));
    const plus = Number.parseInt(digitsOnly(get("plus_ones")), 10);
    guests.push({
      prefix: get("prefix").slice(0, 40) || null,
      full_name: full,
      first_name: (first || (get("full_name") ? "" : full.split(" ")[0])).slice(0, 80) || null,
      last_name: last.slice(0, 80) || null,
      email, phone,
      allowed_plus_ones: Number.isFinite(plus) ? Math.max(0, Math.min(10, plus)) : null,
    });
  });
  return { guests, skipped };
}

// Only a name is needed. Email and phone are optional, because some hosts share personal links themselves.
export function canImport(map: Role[]) {
  const has = (role: Role) => map.includes(role);
  return { name: has("full_name") || has("first_name") || has("last_name") };
}
