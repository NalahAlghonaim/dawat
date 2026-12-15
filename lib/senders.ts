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

export type Outgoing = {
  to: string; subject: string; message: string; link: string; preview: string | null;
  language: Language; replyTo?: string; title: string;
};

const escape = (value: string) => value.replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

export function emailHtml(mail: Outgoing) {
  const ar = mail.language === "ar";
  const dir = ar ? "rtl" : "ltr";
  const paragraphs = mail.message.split(/\n{2,}/).map(p => '<p style="margin:0 0 14px">' + escape(p).replace(/\n/g, "<br>") + "</p>").join("");
  const button = ar ? "افتحوا الدعوة" : "Open your invitation";
  const footer = ar ? "وصلتكم هذه الدعوة عن طريق دعوات. إذا ما كنتم تتوقعونها، تجاهلوها." : "This invitation was sent with Dawat. If you weren't expecting it, you can ignore it.";
  return `<!doctype html><html lang="${mail.language}" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(mail.subject)}</title></head>
<body style="margin:0;background:#f4efe8;font-family:Georgia,'Times New Roman',serif;color:#2b2420">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4efe8"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fffdf9;border:1px solid #e6dccf;border-radius:10px" dir="${dir}">
${mail.preview ? `<tr><td style="padding:22px 22px 0" align="center"><a href="${escape(mail.link)}"><img src="${escape(mail.preview)}" width="300" alt="${escape(mail.title)}" style="display:block;width:300px;max-width:100%;height:auto;border-radius:6px"></a></td></tr>` : ""}
<tr><td style="padding:24px 26px 8px;font-size:17px;line-height:1.6;text-align:${ar ? "right" : "left"}">${paragraphs}</td></tr>
<tr><td style="padding:4px 26px 28px" align="center"><a href="${escape(mail.link)}" style="display:inline-block;background:#3b2a2f;color:#fffdf9;text-decoration:none;padding:13px 26px;border-radius:6px;font-size:16px;font-family:Arial,sans-serif">${button}</a></td></tr>
</table>
<p style="max-width:520px;font:12px/1.5 Arial,sans-serif;color:#7a6e66;margin:16px auto 0">${footer}</p>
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
