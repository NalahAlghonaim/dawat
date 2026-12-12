import { notFound } from "next/navigation";
import { AccountShell } from "../../../components/AccountShell";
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
  return <AccountShell language={language}>
    <iframe className="guest-frame" title={event.title} src={"/i/" + id + "/letter"}
      sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-downloads" referrerPolicy="no-referrer" />
    <a className="primary" href={"/rsvp/" + id + "?lang=" + language}>
      {language === "ar" ? "تأكيد الحضور" : "RSVP"}
    </a>
  </AccountShell>;
}
