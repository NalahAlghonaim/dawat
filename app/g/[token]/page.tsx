import { notFound } from "next/navigation";
import { GuestInvitation } from "../../../components/GuestInvitation";
import { guestInvitation } from "../../../lib/published-invitation";

export default async function PersonalInvitation({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const guest = await guestInvitation(token);
  if (!guest) notFound();
  return <GuestInvitation id={guest.invitation} title={guest.title} language={guest.language} token={token} />;
}
