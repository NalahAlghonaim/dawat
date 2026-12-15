import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { guestInvitation, publicOrigin } from "../../../lib/published-invitation";

type Props = { params: Promise<{ token: string }> };
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const guest = await guestInvitation((await params).token);
  if (!guest) notFound();
  const origin = await publicOrigin();
  const ar = guest.language === "ar";
  const title = guest.title;
  const description = ar ? "دعوة خاصة لك. افتحها للتفاصيل وتأكيد الحضور." : "A personal invitation for you. Open it for the details and RSVP.";
  return {
    title, description,
    robots: { index: false, follow: false },
    referrer: "no-referrer",
    openGraph: {
      type: "website", title, description, siteName: ar ? "دعوات" : "Dawat", locale: ar ? "ar_SA" : "en_GB",
      images: [{ url: new URL("/i/" + guest.invitation + "/preview.jpg", origin), type: "image/jpeg", width: 600, height: 800, alt: title }],
    },
  };
}

export default async function PersonalLayout({ params, children }: Props & { children: ReactNode }) {
  if (!await guestInvitation((await params).token)) notFound();
  return children;
}
