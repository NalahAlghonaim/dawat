import { guestLetter } from "../../../../lib/published-invitation";
import { letterResponse } from "../../../../lib/guest-serve";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const guest = await guestLetter((await params).token);
  if (!guest) return letterResponse(null, request, {});
  const first = guest.first_name || guest.name.split(/\s+/)[0];
  return letterResponse(guest.html, request, {
    first_name: first, last_name: guest.last_name ?? "", name: guest.name, addressee: guest.name,
  });
}
