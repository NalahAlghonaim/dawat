import { extraMusic } from "./music-extra";
import type { Soundtrack } from "./invitation";

export const occasions = [
  { id: "anniversary", ar: "ذكرى سنوية", en: "Anniversary" },
  { id: "wedding", ar: "زفاف", en: "Wedding" },
  { id: "engagement", ar: "مِلكة وخطوبة", en: "Engagement" },
  { id: "graduation", ar: "تخرّج", en: "Graduation" },
  { id: "birthday", ar: "عيد ميلاد", en: "Birthday" },
  { id: "dinner", ar: "عشاء ولمّة", en: "Dinner & gathering" },
  { id: "baby", ar: "مولود", en: "New baby" },
  { id: "launch", ar: "افتتاح وفعالية", en: "Launch & event" },
  { id: "eid", ar: "عيد", en: "Eid celebration" },
] as const;
export type Occasion = (typeof occasions)[number]["id"];
interface BaseTrack {
  id: string;
  occasion: Occasion;
  ar: string;
  en: string;
  artist: string;
  source: string;
}
const goldberg = (file: string) =>
  "https://commons.wikimedia.org/wiki/File:Goldberg_Variations_BWV_988_" +
  file +
  ".flac";
const performer = "Kimiko Ishizaka";
const originalMusic: BaseTrack[] = [
  {
    id: "goldberg-aria",
    occasion: "wedding",
    ar: "آريا غولدبرغ",
    en: "Goldberg Aria",
    artist: performer,
    source: goldberg("01_Aria"),
  },
  {
    id: "harp",
    occasion: "wedding",
    ar: "أنغام الهارب",
    en: "Style of Harp",
    artist: "Umplix",
    source: "https://www.opengameart.org/content/style-of-harp",
  },
  {
    id: "variation-13",
    occasion: "wedding",
    ar: "تنويعة باخ الثالثة عشرة",
    en: "Goldberg Variation XIII",
    artist: performer,
    source: goldberg("14_Variatio_13_a_2_Clav"),
  },
  {
    id: "revelation",
    occasion: "engagement",
    ar: "إلهام",
    en: "Revelation",
    artist: "Indieteur",
    source: "https://www.opengameart.org/content/revelation",
  },
  {
    id: "variation-7",
    occasion: "engagement",
    ar: "رقصة باخ السابعة",
    en: "Goldberg Variation VII",
    artist: performer,
    source: goldberg("08_Variatio_7_a_1_ovvero_2_Clav"),
  },
  {
    id: "variation-19",
    occasion: "engagement",
    ar: "تنويعة باخ التاسعة عشرة",
    en: "Goldberg Variation XIX",
    artist: performer,
    source: goldberg("20_Variatio_19_a_1_Clav"),
  },
  {
    id: "happy",
    occasion: "graduation",
    ar: "فرحة",
    en: "Happy",
    artist: "Alex McCulloch",
    source: "https://www.opengameart.org/content/happy",
  },
  {
    id: "variation-1",
    occasion: "graduation",
    ar: "تنويعة باخ الأولى",
    en: "Goldberg Variation I",
    artist: performer,
    source: goldberg("02_Variatio_1_a_1_Clav"),
  },
  {
    id: "variation-4",
    occasion: "graduation",
    ar: "تنويعة باخ الرابعة",
    en: "Goldberg Variation IV",
    artist: performer,
    source: goldberg("05_Variatio_4_a_1_Clav"),
  },
];
export const moods = [
  { id: "lofi", ar: "لوفاي", en: "Lo-fi" },
  { id: "cozy", ar: "دافئ", en: "Cozy" },
  { id: "reflective", ar: "تأملي", en: "Reflective" },
  { id: "energetic", ar: "حيوي", en: "Energetic" },
  { id: "romantic", ar: "رومانسي", en: "Romantic" },
  { id: "happy", ar: "مبهج", en: "Happy" },
  { id: "funky", ar: "فانكي", en: "Funky" },
  { id: "calm", ar: "هادئ", en: "Calm" },
  { id: "elegant", ar: "راقي", en: "Elegant" },
  { id: "playful", ar: "مرح", en: "Playful" },
  { id: "ambient", ar: "حالم", en: "Dreamy" },
  { id: "jazz", ar: "جاز", en: "Jazz" },
] as const;
export type Mood = (typeof moods)[number]["id"];
export interface Track extends BaseTrack {
  occasions: Occasion[];
  moods: Mood[];
  description: { ar: string; en: string };
}
const originalDetails: Record<string, [Occasion[], Mood[], string, string]> = {
  "goldberg-aria": [["wedding", "engagement", "dinner"], ["romantic", "calm", "elegant"], "بيانو كلاسيكي متأنٍ، مناسب لدعوة ناعمة ورسمية.", "Unhurried classical piano for soft, formal stationery."],
  harp: [["wedding", "engagement", "baby"], ["romantic", "ambient", "calm"], "أنغام هارب خفيفة لأجواء رقيقة وحالمة.", "Light harp phrases for a delicate, dreamy atmosphere."],
  "variation-13": [["wedding", "dinner", "baby"], ["calm", "elegant"], "بيانو هادئ ومساحة تنفّس لدعوة بسيطة.", "Quiet piano with breathing room for a minimal invitation."],
  revelation: [["engagement", "wedding", "baby"], ["romantic", "ambient"], "لحن رقيق لأجواء دافئة وعاطفية.", "A delicate melody for a warm, sentimental mood."],
  "variation-7": [["engagement", "dinner", "eid"], ["happy", "elegant"], "إيقاع كلاسيكي راقص وخفيف للمناسبات الأنيقة.", "A light classical dance rhythm for an elegant celebration."],
  "variation-19": [["engagement", "dinner", "baby"], ["playful", "elegant"], "بيانو خفيف بطابع كلاسيكي ودود.", "Light piano with a friendly classical character."],
  happy: [["graduation", "birthday", "eid", "launch"], ["happy", "playful"], "لحن مبهج وخفيف للاحتفال والأصدقاء.", "A bright, cheerful melody for celebrations with friends."],
  "variation-1": [["graduation", "launch", "eid"], ["happy", "elegant"], "بيانو حيوي يمنح الإعلان إحساسًا بالإنجاز.", "Lively piano that gives an announcement a sense of achievement."],
  "variation-4": [["graduation", "birthday", "eid"], ["happy", "playful"], "جمل بيانو قصيرة ومرحة لكشف الدعوة تدريجيًا.", "Short, playful piano phrases for a layered reveal."],
};
export const music: Track[] = [
  ...originalMusic.map(track => {
    const [occasions, moods, ar, en] = originalDetails[track.id];
    return { ...track, occasions, moods, description: { ar, en } };
  }),
  {
    id: "funky-startup", occasion: "launch", occasions: ["launch", "birthday", "graduation"],
    ar: "بداية فانكي", en: "Funky Startup", artist: "Ado", source: "https://www.opengameart.org/content/funky-startup",
    moods: ["funky", "playful", "happy"], description: { ar: "مقدمة فانكي قصيرة وجريئة لافتتاح مرح.", en: "A short, punchy funk intro for a playful opening." },
  },
  {
    id: "short-jazz", occasion: "dinner", occasions: ["dinner", "launch", "birthday"],
    ar: "جاز قصير", en: "Short Jazz", artist: "Alex McCulloch", source: "https://www.opengameart.org/content/short-jazz",
    moods: ["jazz", "elegant"], description: { ar: "جاز بطابع سينمائي، مناسب لعشاء أو سهرة.", en: "Jazz with a cinematic character for a dinner or evening gathering." },
  },
  {
    id: "feel-good", occasion: "baby", occasions: ["baby", "dinner", "birthday"],
    ar: "مزاج لطيف", en: "Feel Good", artist: "annandistance", source: "https://www.opengameart.org/content/feel-good-slow-ambient-track-with-a-beat",
    moods: ["calm", "ambient", "happy"], description: { ar: "أجواء دافئة مع إيقاع بطيء وخفيف.", en: "Cozy ambient textures with a gentle, slow beat." },
  },
  {
    id: "sunny-side-up", occasion: "birthday", occasions: ["birthday", "graduation", "eid", "dinner"],
    ar: "صباح مشمس", en: "Sunny Side Up", artist: "Alex McCulloch", source: "https://www.opengameart.org/content/sunny-side-up",
    moods: ["happy", "playful", "jazz"], description: { ar: "جاز مرح لأجواء مشرقة ولمّة الأصدقاء.", en: "Playful gypsy jazz for a bright gathering with friends." },
  },
  {
    id: "look-up", occasion: "dinner", occasions: ["dinner", "engagement", "launch"],
    ar: "نظرة للأعلى", en: "Look Up", artist: "Alex McCulloch", source: "https://www.opengameart.org/content/look-up",
    moods: ["jazz", "calm", "elegant"], description: { ar: "جاز غيتار لطيف لدعوة عصرية مريحة.", en: "Easygoing guitar jazz for a relaxed, contemporary invitation." },
  },
  {
    id: "sunset-plains", occasion: "wedding", occasions: ["wedding", "baby", "dinner", "engagement"],
    ar: "سهول الغروب", en: "Sunset Plains", artist: "Yoiyami", source: "https://www.opengameart.org/content/sunset-plains",
    moods: ["ambient", "calm", "romantic"], description: { ar: "غيتار ناعم وخلفية حالمة لأجواء هادئة.", en: "Gentle guitar and drifting ambient pads for a peaceful atmosphere." },
  },
  ...extraMusic,
];

export function searchableTrack(track: Track) {
  const labels = [...occasions.filter(o => track.occasions.includes(o.id)), ...moods.filter(m => track.moods.includes(m.id))];
  return [track.ar, track.en, track.artist, track.description.ar, track.description.en, ...labels.flatMap(label => [label.ar, label.en])].join(" ");
}

export function normaliseMusicSearch(value: string) {
  return value.toLocaleLowerCase().normalize("NFKD").replace(/[\u064b-\u065f\u0670]/g, "").replace(/[أإآ]/g, "ا").trim();
}

export const musicCatalogue = music.map(track => ({
  id: track.id, title: track.en, occasions: track.occasions, moods: track.moods, description: track.description.en, clipSeconds: 20,
}));

export function selectedTrack(sound?: Soundtrack) {
  if (sound?.kind === "piano") return music[0];
  return sound?.kind === "library"
    ? music.find((track) => track.id === sound.id)
    : undefined;
}
export function trackUrl(track: Track) {
  return "/audio/" + track.id + ".m4a";
}
