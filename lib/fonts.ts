import type { Language } from "./invitation";

// Every typeface the studio and the AI designer may use. Each has an Arabic-capable fallback.
export const fontKeys = ["classic", "modern", "kufi", "ruqaa", "serif", "display", "rounded", "script", "pixel", "deco", "neon", "groovy", "marker", "cairo", "rakkas", "playful"] as const;
export type FontKey = (typeof fontKeys)[number];

const families: Record<FontKey, { en: string; ar: string; load: string[]; label: [string, string]; mood: string }> = {
  classic: { en: "Georgia, Amiri, serif", ar: "Amiri, serif", load: ["24px Amiri"], label: ["كلاسيكي", "Classic"], mood: "traditional, formal, Arabic naskh" },
  modern: { en: "PlexArabic, Arial, sans-serif", ar: "PlexArabic, Arial, sans-serif", load: ["18px PlexArabic"], label: ["بسيط", "Simple"], mood: "clean, neutral, readable body text" },
  kufi: { en: "ReemKufi, PlexArabic, sans-serif", ar: "ReemKufi, PlexArabic, sans-serif", load: ["36px ReemKufi"], label: ["كوفي", "Kufi"], mood: "geometric Arabic display, modern Gulf" },
  ruqaa: { en: "ArefRuqaa, Amiri, serif", ar: "ArefRuqaa, Amiri, serif", load: ["36px ArefRuqaa"], label: ["رقعة", "Ruqaa"], mood: "handwritten Arabic, warm, personal" },
  serif: { en: "PlayfairDisplay, Georgia, serif", ar: "ElMessiri, Amiri, serif", load: ["36px PlayfairDisplay", "36px ElMessiri"], label: ["أنيق", "Elegant"], mood: "high-contrast elegant serif, weddings, luxury" },
  display: { en: "Lalezar, PlexArabic, sans-serif", ar: "Lalezar, PlexArabic, sans-serif", load: ["36px Lalezar"], label: ["عريض", "Bold"], mood: "heavy playful poster lettering, parties, birthdays" },
  rounded: { en: "BalooBhaijaan2, PlexArabic, sans-serif", ar: "BalooBhaijaan2, PlexArabic, sans-serif", load: ["36px BalooBhaijaan2"], label: ["دائري", "Rounded"], mood: "friendly bubbly rounded, kids, Y2K, baby showers" },
  script: { en: "GreatVibes, ArefRuqaa, serif", ar: "ArefRuqaa, Amiri, serif", load: ["36px GreatVibes", "36px ArefRuqaa"], label: ["يدوي", "Script"], mood: "flowing calligraphic script for names only" },
  pixel: { en: "VT323, PlexArabic, monospace", ar: "PlexArabic, monospace", load: ["36px VT323"], label: ["بكسل", "Pixel"], mood: "retro computer pixel type, Y2K, gaming, 90s" },
  deco: { en: "CinzelDecorative, ElMessiri, serif", ar: "ElMessiri, Amiri, serif", load: ["36px CinzelDecorative", "36px ElMessiri"], label: ["ملكي", "Regal"], mood: "art deco capitals, glam, gold, gala, formal titles" },
  neon: { en: "Monoton, Rakkas, sans-serif", ar: "Rakkas, Lalezar, sans-serif", load: ["36px Monoton", "36px Rakkas"], label: ["نيون", "Neon"], mood: "80s neon sign lines, nightlife, disco, retro futurism, big short titles only" },
  groovy: { en: "Shrikhand, Lalezar, sans-serif", ar: "Lalezar, sans-serif", load: ["36px Shrikhand", "36px Lalezar"], label: ["سبعينات", "Groovy"], mood: "70s groovy chunky italic, retro, fun, sunsets" },
  marker: { en: "PermanentMarker, Marhey, sans-serif", ar: "Marhey, PlexArabic, sans-serif", load: ["36px PermanentMarker", "36px Marhey"], label: ["قلم", "Marker"], mood: "hand-drawn marker, casual, scrapbook, zine, street" },
  cairo: { en: "Cairo, PlexArabic, sans-serif", ar: "Cairo, PlexArabic, sans-serif", load: ["36px Cairo"], label: ["عصري", "Modern"], mood: "modern geometric sans, minimal, corporate, graduation" },
  rakkas: { en: "Rakkas, Lalezar, serif", ar: "Rakkas, Lalezar, serif", load: ["36px Rakkas"], label: ["رقّاص", "Poster"], mood: "bold decorative Arabic display, festive, Ramadan, Eid, vintage poster" },
  playful: { en: "Marhey, BalooBhaijaan2, sans-serif", ar: "Marhey, BalooBhaijaan2, sans-serif", load: ["36px Marhey"], label: ["مرح", "Playful"], mood: "playful hand-lettered Arabic and Latin, kids, casual gatherings" },
};

export function fontFamily(key: string | undefined, language: Language) {
  const font = families[(key ?? "classic") as FontKey] ?? families.classic;
  return language === "ar" ? font.ar : font.en;
}
export function fontLoads(keys: (string | undefined)[]) {
  return Array.from(new Set(keys.flatMap(key => families[(key ?? "classic") as FontKey]?.load ?? [])));
}
export function fontLabel(key: FontKey, ui: Language) {
  return families[key].label[ui === "ar" ? 0 : 1];
}
export const fontGuide = fontKeys.map(key => key + ": " + families[key].mood).join("\n");

const fontFiles: Record<string, string> = {
  Amiri: "Amiri-Regular.ttf", PlexArabic: "IBMPlexSansArabic-Regular.ttf", ReemKufi: "ReemKufi.ttf", ArefRuqaa: "ArefRuqaa-Regular.ttf",
  PlayfairDisplay: "PlayfairDisplay.ttf", ElMessiri: "ElMessiri.ttf", Lalezar: "Lalezar.ttf", BalooBhaijaan2: "BalooBhaijaan2.ttf",
  GreatVibes: "GreatVibes.ttf", VT323: "VT323.ttf", CinzelDecorative: "CinzelDecorative.ttf", Monoton: "Monoton.ttf",
  Shrikhand: "Shrikhand.ttf", PermanentMarker: "PermanentMarker.ttf", Marhey: "Marhey.ttf", Cairo: "Cairo.ttf", Rakkas: "Rakkas.ttf",
};

// @font-face rules for live text on hosted guest pages. The files are served from this site.
export function fontFaceCss(keys: string[], language: Language) {
  const names = new Set(["PlexArabic"]);
  for (const key of keys) for (const name of fontFamily(key, language).split(",").map(n => n.trim()))
    if (fontFiles[name]) names.add(name);
  return [...names].map(name => "@font-face{font-family:" + name + ";src:url(/fonts/" + fontFiles[name] + ') format("truetype");font-display:swap}').join("");
}
