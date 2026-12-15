import type { Metadata } from "next";

export const metadata: Metadata = { title: "قوائم الضيوف | Guest lists", robots: { index: false, follow: false } };

export default function GuestsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
