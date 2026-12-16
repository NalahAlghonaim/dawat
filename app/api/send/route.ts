import { requestDatabase } from "../../../lib/supabase/server";
import { channels, sendEmails, sendWhatsApp, type Outgoing } from "../../../lib/senders";
import { fillMerge, guestValues } from "../../../lib/merge";
import type { EmailColours } from "../../../lib/senders";
import { personalPath, serverOrigin } from "../../../lib/site";
import { validInvitationId } from "../../../lib/invitation-links";
import type { Language } from "../../../lib/invitation";

export const runtime = "nodejs";
export const maxDuration = 60;

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// Which automatic channels this site has. Hosts without them send WhatsApp messages one by one.
export async function GET() {
  return json(channels());
}

type Guest = { id: string; token: string; prefix: string | null; first_name: string | null; last_name: string | null; full_name: string; email: string | null; phone: string | null };

export async function POST(request: Request) {
  const database = requestDatabase(request);
  if (!database) return json({ error: "sign_in_required" }, 401);
  const { data: { user } } = await database.auth.getUser(request.headers.get("authorization")!.slice(7));
  // Guests (no account yet) may send a few emails. The database enforces their small limit.
  if (!user || (!user.is_anonymous && !user.email_confirmed_at)) return json({ error: "sign_in_required" }, 401);
  const body = await request.json().catch(() => null) as {
    invitation?: string; channel?: string; guests?: unknown; message?: string; subject?: string; language?: string;
  } | null;
  const channel = body?.channel === "email" || body?.channel === "whatsapp" ? body.channel : null;
  const ids = Array.isArray(body?.guests) ? body.guests.filter((id): id is string => typeof id === "string" && validInvitationId(id)).slice(0, 25) : [];
  if (!body?.invitation || !validInvitationId(body.invitation) || !channel || !ids.length) return json({ error: "invalid_request" }, 400);
  if (!channels()[channel]) return json({ error: "channel_unavailable" }, 409);
  const message = String(body.message ?? "").slice(0, 1200);
  const subject = String(body.subject ?? "").replace(/\s+/g, " ").slice(0, 140);

  const event = await database.from("invitations").select("id,title,language,published").eq("id", body.invitation).maybeSingle();
  if (event.error || !event.data) return json({ error: "invitation_missing" }, 404);
  if (!event.data.published) return json({ error: "not_published" }, 409);
  const invitation = event.data;
  // The message is written in the language the host chose for it, which may differ from the card's.
  const language: Language = body.language === "ar" || body.language === "en" ? body.language : invitation.language as Language;
  const listed = await database.from("guests").select("id,token,prefix,first_name,last_name,full_name,email,phone")
    .eq("invitation_id", body.invitation).in("id", ids);
  if (listed.error) return json({ error: "guests_unavailable" }, 500);
  const guests = (listed.data as Guest[]).filter(g => channel === "email" ? g.email : g.phone);
  if (!guests.length) return json({ results: [] });

  const allowance = await database.rpc("reserve_sends", { p_channel: channel, p_count: guests.length });
  if (allowance.error) {
    if (/guest_trial_limit/.test(allowance.error.message)) return json({ error: "guest_limit_reached" }, 429);
    const quota = /send_quota/.test(allowance.error.message);
    return json({ error: quota ? "send_quota" : /confirm_email/.test(allowance.error.message) ? "confirm_email" : "send_unavailable" }, quota ? 429 : 403);
  }
  const batch = guests.slice(0, Number(allowance.data));
  const origin = serverOrigin(request);
  const preview = /^https:\/\//.test(origin) ? origin + "/i/" + invitation.id + "/preview.jpg" : null;
  let errors: (string | null)[];
  if (channel === "email") {
    const palette = await database.rpc("invitation_colours", { p_invitation: invitation.id });
    const colours = palette.error ? null : palette.data as EmailColours | null;
    const mails: Outgoing[] = batch.map(guest => {
      const values = guestValues({ prefix: guest.prefix, first_name: guest.first_name, last_name: guest.last_name, name: guest.full_name });
      const link = origin + personalPath(guest.token);
      const text = fillMerge(message, values).replace(/\{link\}/g, link).trim();
      return {
        to: guest.email!, link, preview, language, colours, title: invitation.title, replyTo: user.email ?? undefined,
        subject: fillMerge(subject, values) || (language === "ar" ? "دعوة: " : "You're invited: ") + invitation.title,
        message: text || (language === "ar" ? "يسعدنا حضورك." : "We would love you to join us."),
      };
    });
    errors = await sendEmails(mails);
  } else {
    errors = [];
    for (const guest of batch) {
      const values = guestValues({ prefix: guest.prefix, first_name: guest.first_name, last_name: guest.last_name, name: guest.full_name });
      errors.push(await sendWhatsApp(guest.phone!, values.first_name, invitation.title, guest.token, language));
    }
  }
  const now = new Date().toISOString();
  await Promise.all(batch.map((guest, i) => database.from("guests").update(errors[i]
    ? { send_error: errors[i] }
    : { sent_via: channel, sent_at: now, send_error: null }).eq("id", guest.id)));
  return json({
    results: batch.map((guest, i) => ({ id: guest.id, ok: !errors[i], error: errors[i] ?? undefined })),
    skipped: guests.length - batch.length,
    guest: !!user.is_anonymous,
  });
}
