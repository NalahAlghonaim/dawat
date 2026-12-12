import type { Soundtrack } from "./invitation";

export const occasions = [
  { id: "wedding", ar: "زفاف", en: "Wedding" },
  { id: "engagement", ar: "مِلكة وخطوبة", en: "Engagement" },
  { id: "graduation", ar: "تخرّج", en: "Graduation" },
] as const;
export type Occasion = (typeof occasions)[number]["id"];
interface Track {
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
export const music: Track[] = [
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
    source: "https://opengameart.org/content/style-of-harp",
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
    source: "https://opengameart.org/content/revelation",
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
    source: "https://opengameart.org/content/happy",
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
export function selectedTrack(sound?: Soundtrack) {
  if (sound?.kind === "piano") return music[0];
  return sound?.kind === "library"
    ? music.find((track) => track.id === sound.id)
    : undefined;
}
export function trackUrl(track: Track) {
  return "/audio/" + track.id + ".m4a";
}
