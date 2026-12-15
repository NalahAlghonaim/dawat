import type {
  BorderStyle, Enter, EnvelopeStyle, Gradient, Loop, Mask, Opening, OrnamentKey, PaperShape, PhotoFilter, Seal, TextEffect, Texture,
} from "./scene";

type L = [string, string];
export const textureLabels: Record<Texture, L> = {
  flat: ["سادة", "Plain"], linen: ["كتان", "Linen"], grain: ["ورق ناعم", "Fine grain"], kraft: ["كرافت", "Kraft"], marble: ["رخام", "Marble"],
  watercolour: ["ألوان مائية", "Watercolour"], vellum: ["شفاف", "Vellum"], glitter: ["لمعة", "Glitter"], holo: ["هولوغرام", "Holographic"],
  chrome: ["كروم", "Chrome"], checker: ["مربعات", "Checker"], gingham: ["كاروهات", "Gingham"], grid: ["شبكة", "Grid"], dots: ["نقاط", "Polka dots"],
  stripes: ["خطوط", "Stripes"], stars: ["نجوم", "Stars"], halftone: ["نقاط متدرجة", "Halftone"], geometric: ["زخرفة هندسية", "Geometric"],
  waves: ["موج", "Waves"], terrazzo: ["تيرازو", "Terrazzo"], clouds: ["غيوم", "Clouds"], sunrays: ["أشعة", "Sun rays"],
};
export const borderLabels: Record<BorderStyle, L> = {
  none: ["بدون", "None"], line: ["خط", "Line"], double: ["خطين", "Double"], dotted: ["منقط", "Dotted"], dashed: ["متقطع", "Dashed"],
  deco: ["آرت ديكو", "Art deco"], scallop: ["أقواس", "Scallop"], lace: ["دانتيل", "Lace"], geometric: ["نجوم هندسية", "Geometric"],
  film: ["فيلم", "Film strip"], corners: ["زوايا", "Corners"], rope: ["حبل", "Rope"], neon: ["نيون", "Neon"], checker: ["مربعات", "Checker"],
  zigzag: ["زقزاق", "Zigzag"], arch: ["قوس", "Arch"], stitch: ["خياطة", "Stitch"], dots: ["حبات", "Beads"],
};
export const shapeLabels: Record<PaperShape, L> = {
  rectangle: ["مستطيل", "Rectangle"], rounded: ["حواف دائرية", "Rounded"], arch: ["قوس", "Arch"], scalloped: ["مزخرف", "Scalloped"],
  ticket: ["تذكرة", "Ticket"], stamp: ["طابع", "Stamp"], circle: ["كبسولة", "Capsule"],
};
export const gradientLabels: Record<Gradient, L> = {
  none: ["لون واحد", "Solid"], linear: ["تدرج", "Linear"], radial: ["دائري", "Radial"], sunset: ["غروب", "Sunset"], mesh: ["ضبابي", "Soft mesh"],
};
export const effectLabels: Record<TextEffect, L> = {
  none: ["بدون", "None"], shadow: ["ظل", "Shadow"], outline: ["إطار", "Outline"], glow: ["توهج", "Glow"], neon: ["نيون", "Neon"],
  foil: ["ذهبي لامع", "Foil"], chrome: ["كروم", "Chrome"], gradient: ["تدرج", "Gradient"], emboss: ["بارز", "Emboss"],
  sticker: ["ستيكر", "Sticker"], highlight: ["هايلايت", "Highlighter"], extrude: ["ثلاثي الأبعاد", "3D"], retro: ["ريترو", "Retro"],
};
export const enterLabels: Record<Enter, L> = {
  none: ["ثابت", "None"], fade: ["يظهر بهدوء", "Fade"], rise: ["يطلع", "Rise"], drop: ["ينزل", "Drop"], zoom: ["تكبير", "Zoom"],
  pop: ["ينط", "Pop"], spin: ["يلف", "Spin in"], "slide-start": ["ينزلق من البداية", "Slide from start"], "slide-end": ["ينزلق من النهاية", "Slide from end"],
  unfold: ["ينفرد", "Unfold"], flip: ["ينقلب", "Flip"],
};
export const loopLabels: Record<Loop, L> = {
  none: ["بدون", "None"], float: ["يطفو", "Float"], pulse: ["ينبض", "Pulse"], sway: ["يتمايل", "Sway"], spin: ["يدور", "Spin"],
  twinkle: ["يلمع", "Twinkle"], bounce: ["يتنطط", "Bounce"], shimmer: ["يتوهج", "Shimmer"], wiggle: ["يهتز", "Wiggle"],
};
export const maskLabels: Record<Mask, L> = {
  none: ["بدون", "None"], rounded: ["حواف دائرية", "Rounded"], circle: ["دائرة", "Circle"], oval: ["بيضاوي", "Oval"], arch: ["قوس", "Arch"],
  heart: ["قلب", "Heart"], star: ["نجمة", "Star"], blob: ["شكل حر", "Blob"], polaroid: ["بولارويد", "Polaroid"], stamp: ["طابع", "Stamp"], film: ["فيلم", "Film"],
};
export const filterLabels: Record<PhotoFilter, L> = {
  none: ["بدون", "None"], mono: ["أبيض وأسود", "Mono"], sepia: ["بني قديم", "Sepia"], warm: ["دافي", "Warm"], cool: ["بارد", "Cool"],
  vintage: ["فينتج", "Vintage"], fade: ["باهت", "Faded"], vivid: ["زاهي", "Vivid"], noir: ["نوار", "Noir"], dream: ["حالم", "Dreamy"],
  y2k: ["ألفينات", "Y2K"], duotone: ["لونين", "Duotone"],
};
export const openingLabels: Record<Opening, [string, string, string, string]> = {
  envelope: ["ظرف", "Envelope", "الكرت يطلع من ظرف", "The card slides out of an envelope"],
  unfold: ["كرت مطوي", "Folded card", "الكرت ينفتح من الطية", "A folded card opens up"],
  gatefold: ["بابين", "Gatefold", "بابين ينفتحون من الوسط", "Two doors open from the middle"],
  curtain: ["ستارة", "Curtain", "ستارة تنفتح للجهتين", "A curtain parts to both sides"],
  reveal: ["يطلع", "Reveal", "الكرت يطلع بهدوء", "The card rises into view"],
  build: ["يتركّب", "Build", "الكرت ينبني من تحت لفوق", "The card builds from the bottom up"],
};
export const envelopeLabels: Record<EnvelopeStyle, L> = {
  classic: ["كلاسيكي", "Classic"], pointed: ["مدبب", "Pointed"], square: ["مربع", "Square flap"], pocket: ["جيب", "Pocket"], wallet: ["محفظة", "Wallet"],
};
export const sealLabels: Record<Seal, L> = {
  none: ["بدون", "None"], wax: ["ختم شمع", "Wax"], heart: ["قلب", "Heart"], star: ["نجمة", "Star"], flower: ["وردة", "Flower"], monogram: ["حروف", "Monogram"],
};
export const ornamentGroups: { ar: string; en: string; shapes: OrnamentKey[] }[] = [
  { ar: "أشكال", en: "Shapes", shapes: ["circle", "rect", "pill", "arch", "heart", "star", "sparkle", "star8", "burst", "blob", "ring", "diamond", "hexagon", "triangle", "crescent", "cloud", "lightning"] },
  { ar: "زخارف وفواصل", en: "Ornaments & dividers", shapes: ["divider", "flourish", "swirl", "laurel", "rosette", "corner", "line", "wave", "zigzag", "dots", "banner"] },
  { ar: "إطارات", en: "Frames", shapes: ["frame-arch", "frame-oval", "frame-double", "frame-scallop", "window", "polaroid", "ticket", "tag", "bubble"] },
  { ar: "كولاج", en: "Collage", shapes: ["tape", "brush", "checker", "stripes", "confetti", "halftone", "sunburst"] },
  { ar: "خليجي وإسلامي", en: "Gulf & Islamic", shapes: ["lantern", "dome", "palm", "dallah", "geometric", "crescent", "star8"] },
];
