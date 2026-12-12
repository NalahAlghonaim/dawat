import { notFound } from "next/navigation";
import { GuestInvitation as Invitation } from "../../../components/GuestInvitation";
import { publishedInvitation } from "../../../lib/published-invitation";

export default async function GuestInvitation({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const { id } = await params;
  const event = await publishedInvitation(id);
  if (!event) notFound();
  const { lang } = await searchParams;
  const language = lang === "en" || lang === "ar" ? lang : event.language;
  return <Invitation id={id} title={event.title} language={language} />;
}
