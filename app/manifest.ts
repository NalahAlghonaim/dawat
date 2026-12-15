import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "دعوات Dawat",
    short_name: "دعوات",
    description: "صمّموا دعوتكم وأرسلوها لكل ضيف باسمه. Design an invitation and send it to every guest by name.",
    start_url: "/",
    display: "standalone",
    dir: "rtl",
    lang: "ar-SA",
    background_color: "#fcfaf6",
    theme_color: "#592c3d",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
