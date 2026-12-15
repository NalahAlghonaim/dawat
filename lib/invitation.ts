import type { MergeValues } from "./merge";
import type { FontKey } from "./fonts";
import type { VisualArtifact } from "./artifacts";
import type { Composition } from "./composition";
import type { Scene } from "./scene";
export type Language = "ar" | "en";
export type CalendarDisplay = "gregory" | "islamic-umalqura" | "both";
export type GuestTone = "feminine" | "masculine" | "plural";
export type Format = "image" | "video" | "web";
export const motifs = [
  "garden",
  "jasmine",
  "chandelier",
  "arch",
  "weave",
  "petals",
  "plain",
  "ribbon",
  "scholar",
] as const;
export type Motif = (typeof motifs)[number];
export type Layout = "crown" | "ground";
export type Finish = "simple" | "frame" | "ornament";
export interface Design {
  motif: Motif;
  paper: string;
  ink: string;
  accent: string;
  layout: Layout;
  font: FontKey;
  finish?: Finish;
  presentation?: "card" | "stationery";
  paperShape?: "rectangle" | "rounded" | "arch" | "scalloped" | "custom";
  paperPath?: string;
  envelopeColour?: string;
  showSeal?: boolean;
  ornamentMotion?: "still" | "descend" | "float" | "pulse";
  ornamentGlow?: boolean;
  tintArtwork?: boolean;
  composition?: Composition;
}
export interface Facts {
  title: string;
  names: string;
  wording: string;
  date: string;
  time: string;
  venue: string;
  rsvp: string;
}
export interface Reference {
  id: string;
  image: string;
  preview: string;
  colours: string[];
  balance: Layout;
  focus: "palette" | "composition" | "mood" | "artwork";
  note: string;
}
export interface Invitation {
  calendar?: CalendarDisplay;
  timeZone?: string;
  opening?: "envelope" | "reveal" | "curtain" | "build";
  showCalendar?: boolean;
  showLocation?: boolean;
  locationUrl?: string;
  language: Language;
  design: Design;
  facts: Facts;
  artwork: string | null;
  artworkMode?: "panel" | "background" | "card";
  artworkTransform?: { x: number; y: number; scale: number; rotation: number; opacity: number };
  foreground?: string;
  artifacts?: VisualArtifact[];
  artPrompt?: string;
  scene?: Scene;
  // Runtime only: whose name fills the magic fields while drawing.
  guest?: MergeValues;
}
export interface Proof {
  provider: "local" | "nebius";
  model: string;
  latencyMs: number;
  tokensPerSec: number | null;
  completionTokens?: number;
  promptTokens?: number;
}
export interface Draft {
  musicSelection?: "auto" | "manual";
  tone?: GuestTone;
  version: 1;
  cloudId?: string;
  cloudOwner?: string;
  ui: Language;
  invitation: Invitation;
  format: Format;
  brief: string;
  references: Reference[];
  template: string | null;
  proof: Proof | null;
  designProof?: {
    model: string;
    latencyMs: number;
    inputTokens: number;
    outputTokens: number;
    cacheWriteTokens: number;
    cacheReadTokens: number;
  } | null;
  sample: boolean;
  videoSeconds?: number;
  soundtrack?: Soundtrack;
}
export type Soundtrack =
  | { kind: "silent" | "piano" }
  | { kind: "library"; id: string }
  | { kind: "upload"; name: string; clip: Blob };
export const maxVideoSeconds = 20;
export const videoDurations = [10, 14, maxVideoSeconds];
export function videoSeconds(value?: number) {
  return value !== undefined && videoDurations.includes(value) ? value : 14;
}
export const limits = {
  title: 56,
  names: 80,
  wording: 220,
  venue: 110,
  rsvp: 120,
};
export const templates: {
  key: string;
  ar: string;
  en: string;
  design: Design;
}[] = [
  {
    key: "najd",
    ar: "روضة نجد",
    en: "Najd Garden",
    design: {
      motif: "garden",
      layout: "ground",
      paper: "#f8f3e7",
      ink: "#35453a",
      accent: "#88754b",
      font: "classic",
    },
  },
  {
    key: "layl",
    ar: "ليلة نيليّة",
    en: "Indigo Night",
    design: {
      motif: "arch",
      layout: "crown",
      paper: "#202e50",
      ink: "#fbefce",
      accent: "#c9aa73",
      font: "classic",
    },
  },
  {
    key: "nasij",
    ar: "نسيج الرّمّان",
    en: "Pomegranate Weave",
    design: {
      motif: "weave",
      layout: "ground",
      paper: "#f6e4d7",
      ink: "#682a37",
      accent: "#a6574f",
      font: "modern",
    },
  },
  {
    key: "ward",
    ar: "بتلات الورد",
    en: "Rose Petals",
    design: {
      motif: "petals",
      layout: "crown",
      paper: "#f9edeb",
      ink: "#56354a",
      accent: "#ab798c",
      font: "classic",
    },
  },
  {
    key: "milkah",
    ar: "شريط المِلكة",
    en: "Engagement Ribbon",
    design: {
      motif: "ribbon",
      layout: "ground",
      paper: "#f7eee6",
      ink: "#533540",
      accent: "#9f667a",
      font: "classic",
    },
  },
  {
    key: "grad",
    ar: "وشاح التخرّج",
    en: "Graduation Tassel",
    design: {
      motif: "scholar",
      layout: "ground",
      paper: "#f6f1e5",
      ink: "#1e384a",
      accent: "#92743e",
      font: "classic",
    },
  },
];
templates.push(
  ...([
    ["ivory", "عاج هادئ", "Ivory Wedding", "plain", "#fbf7ef", "#51463e", "#af9575"],
    ["jasmine", "ليلة فل", "Jasmine Wedding", "jasmine", "#f7f6ee", "#3c5143", "#8c997c"],
    ["birthday", "يومك الحلو", "Birthday Peach", "petals", "#fff0e6", "#7c3d42", "#b57666"],
    ["graduation", "بداية جديدة", "Minimal Graduation", "plain", "#f0f4f5", "#263d4d", "#677f8b"],
    ["eid", "لمة عيد", "Eid Gathering", "arch", "#f5f0e4", "#405243", "#9a7d45"],
    ["dinner", "على العشاء", "Dinner Invitation", "plain", "#283d37", "#f8eedf", "#c8ac80"],
    ["baby", "فرحة مولود", "New Arrival", "ribbon", "#f4edf4", "#654d66", "#aa8ba8"],
    ["launch", "افتتاح", "Launch Night", "weave", "#f3f1ec", "#323433", "#7a8679"],
  ] as const).map(([key, ar, en, motif, paper, ink, accent]) => ({
    key, ar, en, design: { motif, paper, ink, accent, layout: "ground" as const, font: "classic" as const },
  })),
);
export const sampleFacts: Record<Language, Facts> = {
  ar: {
    title: "دعوة زفاف",
    names: "نورة وخالد",
    wording: "بكلّ الحب، ندعوكم لمشاركتنا فرحة زفافنا",
    date: "2027-02-12",
    time: "20:00",
    venue: "حديقة الدار، الدرعية",
    rsvp: "",
  },
  en: {
    title: "A wedding invitation",
    names: "Noura & Khalid",
    wording: "Please join us and our families for our wedding celebration.",
    date: "2027-02-12",
    time: "20:00",
    venue: "Al Dar Garden, Diriyah",
    rsvp: "",
  },
};
export function templateSample(key: string | null, language: Language, tone: GuestTone = "plural"): Facts {
  const facts = { ...sampleFacts[language] };
  const ar = language === "ar";
  const occasions: Record<string, [string, string, string, string]> = {
    birthday: ["دعوة عيد ميلاد", "Birthday celebration", "يسعدنا حضوركم ومشاركتنا فرحة عيد الميلاد", "Join us for a birthday celebration."],
    eid: ["لمة عيد", "An Eid gathering", "كل عام وأنتم بخير، يسعدنا حضوركم في لمّة العيد", "Celebrate Eid with us, good company and warm wishes."],
    dinner: ["دعوة عشاء", "Dinner together", "يسعدنا حضوركم ومشاركتنا أمسية جميلة", "Join us for dinner and an evening together."],
    baby: ["فرحة مولود", "Welcome, little one", "يسعدنا حضوركم ومشاركتنا فرحة مولودنا", "Join us to celebrate our new arrival."],
    launch: ["دعوة افتتاح", "You are invited", "يسرنا حضوركم ومشاركتنا حفل الافتتاح", "Join us to celebrate our opening."],
  };
  if (key && occasions[key]) {
    const copy = occasions[key];
    facts.title = copy[ar ? 0 : 1];
    facts.wording = copy[ar ? 2 : 3];
    facts.names = ar ? "نورة" : "Noura";
  }
  if (key === "grad" || key === "graduation") {
    facts.title = ar ? "دعوة تخرّج" : "A graduation invitation";
    facts.names = ar ? "ريم" : "Reem";
    facts.wording = ar
      ? "تمّت بحمد الله رحلة الدراسة، ويسعدني تشاركوني فرحة تخرّجي"
      : "Join me to celebrate my graduation and the beginning of a new chapter.";
  } else if (key === "milkah") {
    facts.title = ar ? "دعوة مِلكة" : "An engagement invitation";
    facts.wording = ar
      ? "بكلّ المحبّة، نعزمكم على مِلكتنا ونفرح بوجودكم بيننا"
      : "Our families would love you to join us to celebrate our engagement.";
  }
  if (ar && tone !== "plural") {
    const suffix = tone === "feminine" ? "كِ" : "كَ";
    facts.wording = key === "grad"
      ? "يسعدني حضور" + suffix + " ومشاركتي فرحة تخرّجي"
      : facts.wording.replace(/كم/g, suffix);
  }
  return facts;
}
export function initialDraft(): Draft {
  return {
    version: 1,
    ui: "ar",
    invitation: {
      language: "ar",
      facts: { ...sampleFacts.ar },
      design: { ...templates[0].design },
      artwork: null,
    },
    brief: "",
    tone: "plural",
    references: [],
    format: "image",
    template: "najd",
    proof: null,
    sample: true,
  };
}
export function dateLabel(facts: Facts, language: Language, calendar: CalendarDisplay = "gregory") {
  if (!validDate(facts.date)) return "";
  const date = new Date(facts.date + "T12:00:00Z");
  const locale = language === "ar" ? "ar-SA" : "en-GB";
  function format(system: "gregory" | "islamic-umalqura", includeWeekday: boolean) {
    return new Intl.DateTimeFormat(locale, {
      calendar: system,
      weekday: includeWeekday ? "long" : undefined,
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    }).format(date);
  }
  if (calendar === "both") return format("gregory", true) + "\n" + format("islamic-umalqura", false);
  return format(calendar === "islamic-umalqura" ? calendar : "gregory", true);
}
export function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + "T12:00:00Z");
  return Number.isFinite(+d) && d.toISOString().slice(0, 10) === value;
}
export function timeLabel(time: string, lang: Language) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return "";
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-SA" : "en-GB", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  }).format(new Date("2000-01-01T" + time + ":00Z"));
}
export function luminance(hex: string) {
  const v = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}
export function readableInk(paper: string, ink: string) {
  const a = luminance(paper),
    b = luminance(ink);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 4.5
    ? ink
    : a > 0.18
      ? "#211d1b"
      : "#fff9ef";
}
