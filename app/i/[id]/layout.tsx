import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { publishedInvitation, publicOrigin } from "../../../lib/published-invitation";
import { guestPath } from "../../../lib/invitation-links";

type Props = { params: Promise<{ id: string }> };
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const event = await publishedInvitation(id);
  if (!event) notFound();
  const origin = await publicOrigin();
  const ar = event.language === "ar";
  const description = ar ? "افتح الدعوة للاطلاع على التفاصيل وتأكيد الحضور." : "Open your invitation for the details and RSVP.";
  return {
    title: event.title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      type: "website", title: event.title, description, siteName: ar ? "دعوات" : "Dawat",
      locale: ar ? "ar_SA" : "en_GB", url: new URL(guestPath(id, event.language), origin),
      images: [{ url: new URL("/i/" + id + "/preview.jpg", origin), type: "image/jpeg",
        width: 600, height: 800, alt: event.title }],
    },
  };
}

export default async function GuestLayout({ params, children }: Props & { children: ReactNode }) {
  if (!await publishedInvitation((await params).id)) notFound();
  return children;
}
