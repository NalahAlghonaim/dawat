import { publishedInvitation } from "../../../../lib/published-invitation";
import { letterResponse } from "../../../../lib/guest-serve";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const event = await publishedInvitation(id, true);
  // The shared link has no guest, so the envelope shows no name and magic fields keep the host's fallback.
  return letterResponse(event?.guest_html, request, { addressee: "", prefix: "", last_name: "" });
}
