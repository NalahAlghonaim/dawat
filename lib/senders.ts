import nodemailer, { type Transporter } from "nodemailer";
import type { Language } from "./invitation";

// Email goes through Resend when RESEND_API_KEY is set, otherwise through SMTP (for example a Gmail app password).
// WhatsApp goes through the WhatsApp Cloud API with an approved template. Without it, hosts send one by one.

export function channels() {
  return {
    email: !!(process.env.RESEND_API_KEY && process.env.DAWAT_EMAIL_FROM) || !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS),
    whatsapp: !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_TEMPLATE),
  };
}

export type EmailColours = { paper?: string | null; ink?: string | null; accent?: string | null; envelope?: string | null; desk?: string | null; seal?: string | null };

export type Outgoing = {
  to: string; subject: string; message: string; link: string; preview: string | null;
  language: Language; replyTo?: string; title: string; colours?: EmailColours | null;
};

const escape = (value: string) => value.replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

const hex = (value: string | null | undefined) => value && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : null;
const rgb = (value: string) => [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16));
const luminance = (value: string) => {
  const [r, g, b] = rgb(value).map(c => { const v = c / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  return .2126 * r + .7152 * g + .0722 * b;
};
export const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + .05) / (y + .05);
};
const mix = (a: string, b: string, amount: number) => "#" + rgb(a).map((c, i) => Math.round(c + (rgb(b)[i] - c) * amount).toString(16).padStart(2, "0")).join("");
const readable = (background: string, preferred: string | null, minimum = 4.5) =>
  preferred && contrast(background, preferred) >= minimum ? preferred : luminance(background) > .4 ? "#1f1a17" : "#fffdf9";

// The email takes the invitation's own colours: the envelope around it, the card's paper inside, and its ink for words.
export function emailPalette(colours?: EmailColours | null) {
  const paper = hex(colours?.paper) ?? "#fffdf9";
  const outside = hex(colours?.envelope) ?? hex(colours?.desk) ?? mix(paper, "#000000", .06);
  const ink = readable(paper, hex(colours?.ink));
  const button = [hex(colours?.seal), hex(colours?.accent), hex(colours?.envelope), ink].find(c => c && contrast(c, paper) >= 3) ?? ink;
  return {
    outside, paper, ink, button, buttonText: readable(button, paper),
    edge: mix(paper, ink, .14), note: readable(outside, mix(outside, luminance(outside) > .4 ? "#000000" : "#ffffff", .62)),
  };
}

export function emailHtml(mail: Outgoing) {
  const ar = mail.language === "ar";
  const dir = ar ? "rtl" : "ltr";
  const c = emailPalette(mail.colours);
  const paragraphs = mail.message.split(/\n{2,}/).map(p => '<p style="margin:0 0 14px">' + escape(p).replace(/\n/g, "<br>") + "</p>").join("");
  const button = ar ? "افتحوا الدعوة" : "Open your invitation";
  const footer = ar ? "وصلتكم هذه الدعوة عن طريق دعوات. إذا ما كنتم تتوقعونها، تجاهلوها." : "This invitation was sent with Dawat. If you weren't expecting it, you can ignore it.";
  const font = ar ? "Tahoma,Arial,sans-serif" : "Georgia,'Times New Roman',serif";
  return `<!doctype html><html lang="${mail.language}" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${escape(mail.subject)}</title></head>
<body style="margin:0;background:${c.outside};font-family:${font};color:${c.ink}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${c.outside}" bgcolor="${c.outside}"><tr><td align="center" style="padding:32px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:${c.paper};border:1px solid ${c.edge};border-radius:14px" bgcolor="${c.paper}" dir="${dir}">
${mail.preview ? `<tr><td style="padding:24px 24px 0" align="center"><a href="${escape(mail.link)}"><img src="${escape(mail.preview)}" width="300" alt="${escape(mail.title)}" style="display:block;width:300px;max-width:100%;height:auto;border-radius:8px"></a></td></tr>` : ""}
<tr><td style="padding:24px 28px 8px;font-size:17px;line-height:1.7;color:${c.ink};text-align:${ar ? "right" : "left"}">${paragraphs}</td></tr>
<tr><td style="padding:4px 28px 30px" align="center"><a href="${escape(mail.link)}" style="display:inline-block;background:${c.button};color:${c.buttonText};text-decoration:none;padding:13px 28px;border-radius:8px;font-size:16px;font-family:Arial,sans-serif">${button}</a></td></tr>
</table>
<p style="max-width:520px;font:12px/1.6 Arial,sans-serif;color:${c.note};margin:16px auto 0" dir="${dir}">${footer}</p>
</td></tr></table></body></html>`;
}

export function emailText(mail: Outgoing) {
  return mail.message + "\n\n" + mail.link + "\n";
}

let transport: Transporter | null = null;

export async function sendEmails(list: Outgoing[]): Promise<(string | null)[]> {
  if (process.env.RESEND_API_KEY && process.env.DAWAT_EMAIL_FROM) {
    const response = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(list.map(mail => ({
        from: process.env.DAWAT_EMAIL_FROM, to: [mail.to], subject: mail.subject,
        html: emailHtml(mail), text: emailText(mail), ...(mail.replyTo ? { reply_to: mail.replyTo } : {}),
      }))),
      signal: AbortSignal.timeout(30000),
    });
    if (response.ok) return list.map(() => null);
    const detail = await response.text().catch(() => "");
    return list.map(() => ("resend " + response.status + " " + detail).slice(0, 280));
  }
  transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 465), secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }, pool: true, maxConnections: 2,
  });
  const from = process.env.DAWAT_EMAIL_FROM || process.env.SMTP_USER!;
  return Promise.all(list.map(async mail => {
    try {
      await transport!.sendMail({ from, to: mail.to, subject: mail.subject, html: emailHtml(mail), text: emailText(mail), ...(mail.replyTo ? { replyTo: mail.replyTo } : {}) });
      return null;
    } catch (error) {
      return (error instanceof Error ? error.message : "smtp").slice(0, 280);
    }
  }));
}

export async function sendWhatsApp(phone: string, firstName: string, title: string, token: string, language: Language): Promise<string | null> {
  const version = process.env.WHATSAPP_API_VERSION || "v23.0";
  const response = await fetch("https://graph.facebook.com/" + version + "/" + process.env.WHATSAPP_PHONE_NUMBER_ID + "/messages", {
    method: "POST",
    headers: { Authorization: "Bearer " + process.env.WHATSAPP_TOKEN, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: phone.replace(/\D/g, ""),
      type: "template",
      template: {
        name: process.env.WHATSAPP_TEMPLATE,
        language: { code: (language === "ar" ? process.env.WHATSAPP_TEMPLATE_LANG_AR : process.env.WHATSAPP_TEMPLATE_LANG_EN) || language },
        components: [
          { type: "body", parameters: [{ type: "text", text: firstName.replace(/\s+/g, " ").slice(0, 60) }, { type: "text", text: title.replace(/\s+/g, " ").slice(0, 120) }] },
          { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: token }] },
        ],
      },
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (response.ok) return null;
  const detail = await response.json().catch(() => null) as { error?: { message?: string } } | null;
  return ("whatsapp " + response.status + " " + (detail?.error?.message ?? "")).slice(0, 280);
}
