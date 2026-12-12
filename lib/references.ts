import type { Reference } from "./invitation";
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(Error("decode"));
    img.src = src;
  });
}
export async function readReference(file: File): Promise<Reference> {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 8 * 1024 * 1024 ||
    !file.size
  )
    throw Error("file");
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    if (img.naturalWidth * img.naturalHeight > 40e6) throw Error("size");
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    function resize(max: number) {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    }
    resize(1024);
    const image = canvas.toDataURL("image/jpeg", 0.83);
    const preview = await makeModelPreview(image);
    resize(56);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const bins = new Map<string, { n: number; s: number[] }>();
    const detail = [0, 0];
    for (let i = 0; i < data.length; i += 4) {
      const rgb = [data[i], data[i + 1], data[i + 2]];
      const key = rgb.map((c) => c >> 5).join("-");
      const bin = bins.get(key) ?? { n: 0, s: [0, 0, 0] };
      bin.n++;
      rgb.forEach((v, k) => (bin.s[k] += v));
      bins.set(key, bin);
      if ((i / 4) % canvas.width > 0)
        detail[Math.floor(i / 4 / canvas.width) < canvas.height / 2 ? 0 : 1] +=
          Math.abs(data[i] - data[i - 4]) +
          Math.abs(data[i + 1] - data[i - 3]) +
          Math.abs(data[i + 2] - data[i - 2]);
    }
    const colours = Array.from(bins.values())
      .sort((a, b) => b.n - a.n)
      .slice(0, 6)
      .map(
        (b) =>
          "#" +
          b.s
            .map((v) =>
              Math.round(v / b.n)
                .toString(16)
                .padStart(2, "0"),
            )
            .join(""),
      );
    return {
      id: crypto.randomUUID(),
      preview,
      image,
      colours,
      balance: detail[0] > detail[1] ? "crown" : "ground",
      focus: "mood",
      note: "",
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}


async function makeModelPreview(source: string) {
  const image = await loadImage(source);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d")!;
  function encode(size: number, quality: number) {
    const scale = Math.min(1, size / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", quality);
  }
  const preview = encode(1024, 0.83);
  if (preview.length <= 270000) return preview;
  const compact = encode(768, 0.76);
  return compact.length <= 270000 ? compact : encode(512, 0.68);
}

export async function modelReference(reference: Reference) {
  return {
    colours: reference.colours,
    balance: reference.balance,
    focus: reference.focus,
    note: reference.note,
    preview: await makeModelPreview(reference.image),
  };
}
