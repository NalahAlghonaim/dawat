import type { Language } from "./invitation";

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export function validInvitationId(id: string) {
  return uuid.test(id);
}

export function guestPath(id: string, language: Language) {
  return "/i/" + id + "?lang=" + language;
}

export function signInDestination(search: string, language: Language) {
  const fallback = "/account?lang=" + language;
  const value = new URLSearchParams(search).get("next");
  if (!value || !value.startsWith("/")) return fallback;
  try {
    const base = "https://dawat.invalid";
    const target = new URL(value, base);
    if (target.origin !== base) return fallback;
    const parts = target.pathname.split("/");
    const rsvp = parts.length === 3 && parts[1] === "rsvp" && validInvitationId(parts[2]);
    if (!rsvp && target.pathname !== "/account" && target.pathname !== "/guests") return fallback;
    const lang = target.searchParams.get("lang");
    const send = target.pathname === "/account" && target.searchParams.get("send") === "1" ? "&send=1" : "";
    return target.pathname + "?lang=" + (lang === "ar" || lang === "en" ? lang : language) + send;
  } catch {
    return fallback;
  }
}

export function whatsAppUrl(title: string, url: string) {
  return "https://wa.me/?text=" + encodeURIComponent(title + "\n" + url);
}

export function emailInvitationUrl(title: string, url: string, language: Language) {
  const message = language === "ar" ? "يسعدنا حضورك. تفاصيل الدعوة وتأكيد الحضور:" : "We would love you to join us. View the invitation and RSVP:";
  return "mailto:?subject=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(message + "\n\n" + url);
}
