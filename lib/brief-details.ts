import { validDate, limits, type Facts, type Language, type GuestTone } from "./invitation";
const occasions = [
  {
    match: /تخر[ّ]?ج|graduation/i,
    ar: ["دعوة تخرّج", "يسعدنا حضوركم ومشاركتكم فرحة التخرّج."],
    en: [
      "Graduation celebration",
      "Please join us to celebrate this graduation with family and friends.",
    ],
  },
  {
    match: /خطوب|خطبة|م[ِ]?لكة|engagement/i,
    ar: ["دعوة مِلكة", "بكل محبة، ندعوكم لمشاركتنا فرحة المِلكة."],
    en: [
      "An engagement invitation",
      "We would love to celebrate our engagement with you.",
    ],
  },
  {
    match: /زواج|زفاف|عرس|wedding/i,
    ar: ["دعوة زفاف", "بكلّ الحب، ندعوكم لمشاركتنا فرحة زفافنا."],
    en: [
      "A wedding invitation",
      "Please join us and our families to celebrate our wedding.",
    ],
  },
  {
    match: /ميلاد|birthday/i,
    ar: ["دعوة عيد ميلاد", "يسعدنا حضوركم ومشاركتكم فرحة عيد الميلاد."],
    en: [
      "A birthday invitation",
      "Join us for a birthday celebration with the people we love.",
    ],
  },
];
const colours = [
  { match: /كحلي|نيلي|navy|indigo/i, hex: "#223454" },
  { match: /ذهبي|ذهبية|\bgold\b/i, hex: "#b49a61" },
  { match: /زيتوني|olive/i, hex: "#68724f" },
  { match: /عاجي|كريمي|ivory|cream/i, hex: "#f8f3e8" },
  { match: /خمري|عنابي|burgundy/i, hex: "#653446" },
  { match: /وردي|pink|blush/i, hex: "#eacbd0" },
  { match: /أبيض|ابيض|white/i, hex: "#fffaf3" },
  { match: /أسود|اسود|black/i, hex: "#28272b" },
  { match: /سماوي|sky blue/i, hex: "#b7d5e3" },
  { match: /أخضر|اخضر|green/i, hex: "#456549" },
  { match: /بنفسجي|lavender|purple/i, hex: "#ae97bc" },
];
export function namedPalette(brief: string) {
  const positive = brief.replace(
    /(?:بدون|من دون|بلا|without|no)\s+[\p{L}ّ]+/giu,
    "",
  );
  const matched = colours
    .flatMap((c) => {
      const m = c.match.exec(positive);
      return m ? [{ hex: c.hex, pos: m.index }] : [];
    })
    .sort((a, b) => a.pos - b.pos);
  return matched.map((c) => c.hex);
}
export function groundedCopy(
  brief: string,
  lang: Language,
  raw: Record<string, string>,
  tone: GuestTone = "plural",
  allowBlank = false,
): Pick<Facts, "title" | "names" | "wording" | "venue"> {
  const occasion = occasions.find((o) => o.match.test(brief));
  const chosen =
    occasion?.[lang] ??
    (lang === "ar"
      ? ["دعوة خاصة", "يسعدنا حضوركم ومشاركتكم هذه المناسبة."]
      : ["An invitation", "We would be delighted to celebrate with you."]);
  const singularEnding = tone === "feminine" ? "كِ" : "كَ";
  const fallback = lang === "ar" && tone !== "plural"
    ? chosen[1].replace(/كم/g, singularEnding)
    : chosen[1];
  const explicit = (re: RegExp, max: number) =>
    brief.match(re)?.[1].trim().slice(0, max);
  const supplied = raw.names.trim();
  const fromBrief = (value: string) => {
    const position = brief.toLocaleLowerCase().indexOf(value.toLocaleLowerCase());
    return value && position >= 0 ? brief.slice(position, position + value.length) : "";
  };
  const banned =
    /^(أبي|ابي|أبغى|ابغى|أنا|انا|أريد|اريد|دعوة|زواج|عروس|العريس|العروس|اسم|I|we|wedding|bride|groom)$/i;
  const names =
    explicit(
      /(?:الأسماء|الاسم|الأسم|الاسماء|names?)\s*[:：]\s*([^\n،,.؛;]{1,80})/iu,
      limits.names,
    ) ??
    (supplied && !banned.test(supplied) && fromBrief(supplied)
      ? fromBrief(supplied).slice(0, limits.names)
      : undefined) ??
    explicit(
      /\b(?:(?:our|my|the)\s+)?names?\s+(?:are|is)\s+(.+?)(?=\s+(?:i(?:['’]?ll|\s+will)|we(?:['’]?ll|\s+will)|(?:i|we)\s+(?:want|would|can)|please|the\s+(?:date|venue))\b|[\n،,.؛;]|$)/iu,
      limits.names,
    ) ??
    explicit(
      /(?:تخر[ّ]?ج|زفاف|زواج|خطوبة|م[ِ]?لكة|ميلاد)\s+ل([\p{L}\p{M}]+(?:\s+و[\p{L}\p{M}]+)?)(?=[\s،,.؛;]|$)/u,
      limits.names,
    ) ?? "";
  const venue =
    explicit(
      /(?:المكان|الموقع|venue|location)\s*[:：]\s*([^\n،,.؛;]{1,110})/iu,
      limits.venue,
    ) ??
    (raw.venue.trim() && fromBrief(raw.venue.trim())
      ? fromBrief(raw.venue.trim()).slice(0, limits.venue)
      : "");
  const approved = explicit(
    /(?:نص الدعوة|العبارة|wording|invitation text)\s*[:：]\s*[«“"]([^»”"]+)[»”"]/iu,
    limits.wording,
  );
  const line = raw.wording.trim();
  const repeatsNames = !!names && line.toLocaleLowerCase().includes(names.toLocaleLowerCase());
  const wrongLanguage =
    lang === "ar" ? !/[\u0600-\u06ff]/.test(line) : !/[a-z]/i.test(line);
  const usesBrief =
    /ألوان|اللون|بدون|المكان:|التصميم|تصميم|أود أن|تواصلكم|لوحة|نقشة|وصف|prompt|motif|palette|without|#[a-f\d]{6}|\d{2}:\d{2}/iu.test(
      line,
    );
  const matchesTone = lang !== "ar" || (tone === "plural"
    ? !/(?:حضور|ندعو|مشاركت|حيّا|دعوت)ك[َِ]/u.test(line)
    : !/(?:حضور|ندعو|مشاركت|حيّا|دعوت)كم/u.test(line) &&
      !(tone === "feminine" ? /كَ(?=[^\p{L}\p{M}]|$)/u : /كِ(?=[^\p{L}\p{M}]|$)/u).test(line));
  const safe =
    lang === "ar"
      ? /(ندعوك|دعوتك|حضورك|حيّاك|حياك|يسعدنا|يسرنا|يسرّنا|نتشرّف|نتشرف|يا هلا|حيّاكم|حياكم|فرحتنا|مشاركتنا)/u.test(
          line,
        )
      : /join|celebrat|invit|welcome|company|gather/i.test(line);
  return {
    names,
    venue,
    title: raw.title.trim() && !/#[a-f\d]{6}|prompt|palette|التصميم|ألوان/iu.test(raw.title)
      ? raw.title.trim().slice(0, limits.title)
      : allowBlank ? "" : chosen[0],
    wording:
      approved ??
      (!wrongLanguage && !usesBrief && !repeatsNames && safe && matchesTone && line.length <= limits.wording
        ? line
        : allowBlank ? "" : fallback),
  };
}

export function briefSchedule(brief: string) {
  const text = brief.replace(/[٠-٩۰-۹]/g, char => String(char.charCodeAt(0) - (char <= "٩" ? 0x660 : 0x6f0))).replace(/[\u064b-\u065f]/g, "");
  let date = text.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0] ?? "";
  const months = [
    "january|jan|يناير", "february|feb|فبراير", "march|mar|مارس", "april|apr|أبريل|ابريل",
    "may|مايو", "june|jun|يونيو", "july|jul|يوليو", "august|aug|أغسطس|اغسطس",
    "september|sept|sep|سبتمبر", "october|oct|أكتوبر|اكتوبر", "november|nov|نوفمبر", "december|dec|ديسمبر",
  ];
  if (!date) months.some((month, index) => {
    const before = text.match(new RegExp("(?:^|[^0-9])([0-3]?[0-9])(?:st|nd|rd|th)?\\s+(?:" + month + ")[.,]?\\s+(20[0-9]{2})(?![0-9])", "i"));
    const after = text.match(new RegExp("(?:" + month + ")\\s+([0-3]?[0-9])(?:st|nd|rd|th)?[,]?\\s+(20[0-9]{2})(?![0-9])", "i"));
    const match = before ?? after;
    if (!match) return false;
    date = match[2] + "-" + String(index + 1).padStart(2, "0") + "-" + match[1].padStart(2, "0");
    return true;
  });
  if (!date) {
    const numeric = text.match(/\b([0-3]?\d)[/]([01]?\d)[/](20\d{2})\b/);
    if (numeric && Number(numeric[1]) > 12) date = numeric[3] + "-" + numeric[2].padStart(2, "0") + "-" + numeric[1].padStart(2, "0");
  }
  const meridian = text.match(/(?:^|[^0-9])([1-9]|0[1-9]|1[0-2])(?::([0-5]\d))?\s*(am|pm|a\.m\.|p\.m\.|صباحا?|مساء|ص|م)(?=$|[^\p{L}\p{M}])/iu);
  const clock = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  let time = "";
  if (meridian) {
    const pm = /^(p|م)/i.test(meridian[3]);
    time = String(Number(meridian[1]) % 12 + (pm ? 12 : 0)).padStart(2, "0") + ":" + (meridian[2] ?? "00");
  } else if (clock) time = clock[1].padStart(2, "0") + ":" + clock[2];
  return { date: validDate(date) ? date : "", time };
}
