import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { Landing } from "../components/Landing";

export const metadata: Metadata = {
  alternates: { canonical: "/", languages: { "ar-SA": "/?lang=ar", en: "/?lang=en" } },
};

export default async function Home({ searchParams }: { searchParams: Promise<{ view?: string; engine?: string }> }) {
  const language = (await headers()).get("x-dawat-language") === "en" ? "en" : "ar";
  const query = await searchParams;
  if (query.view === "templates" || query.engine === "nebius") {
    const target = new URLSearchParams({ lang: language });
    if (query.view === "templates") target.set("view", "templates");
    if (query.engine === "nebius") target.set("engine", "nebius");
    redirect("/studio?" + target.toString());
  }
  return <Landing language={language} />;
}
