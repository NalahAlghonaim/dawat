// Where guest links point. On a laptop, links use the live site so guests can open them on their phones.
const local = /^(localhost|127\.0\.0\.1|\[::1\])$/i;

export function configuredSite() {
  const value = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  return value && /^https?:\/\//.test(value) ? value : "";
}

// The public address of the site, for metadata, sitemaps and emails.
export function siteOrigin() {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  return configuredSite() || (vercel ? "https://" + vercel : "https://dawat-pi-nine.vercel.app");
}

export function shareOrigin() {
  if (typeof location === "undefined") return configuredSite();
  return local.test(location.hostname) && configuredSite() ? configuredSite() : location.origin;
}

export function isLocalLink(url: string) {
  try { return local.test(new URL(url).hostname); } catch { return false; }
}

export function serverOrigin(request: Request) {
  const own = new URL(request.url).origin;
  return configuredSite() || (local.test(new URL(own).hostname) ? siteOrigin() : own);
}

export const personalPath = (token: string) => "/g/" + token;

export function whatsAppLink(message: string, phone?: string) {
  const to = phone ? phone.replace(/\D/g, "") : "";
  return "https://wa.me/" + to + "?text=" + encodeURIComponent(message);
}
