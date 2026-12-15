import type { Metadata } from "next";

export const metadata: Metadata = { title: "المساعدة | Support", alternates: { canonical: "/support" } };

export default function SupportLayout({ children }: { children: React.ReactNode }) {
  return children;
}
