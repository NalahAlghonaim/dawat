import { guestLimitText } from "../lib/guest-session";
import type { Language } from "../lib/invitation";

// Shown while someone tries Dawat without an account.
export function GuestBanner({ language }: { language: Language }) {
  const ar = language === "ar";
  return <section className="guest-banner" aria-label={ar ? "وضع الضيف" : "Guest mode"}>
    <div>
      <strong>{ar ? "تجربون دعوات كضيف" : "You're trying Dawat as a guest"}</strong>
      <p>{ar ? "كل شي متاح: صمّموا، أضيفوا حتى ٥ ضيوف، وأرسلوا حتى ٥ إيميلات. سوّوا حساب مجاني وتنفتح الحدود، وشغلكم يبقى."
        : "Everything works: design, add up to 5 guests and send up to 5 emails. Create a free account to lift the limits. Your work stays."}</p>
    </div>
    <a className="primary" href={"/sign-in?lang=" + language + "&signup=1"}>{ar ? "سوّوا حساب" : "Create account"}</a>
  </section>;
}

// A guest who reaches a limit always gets a way forward: the reason, plus a link to make an account.
export function withSignUp(text: string): React.ReactNode {
  const ar = text === guestLimitText(true);
  if (!ar && text !== guestLimitText(false)) return text;
  return <>{text} <a href={"/sign-in?lang=" + (ar ? "ar" : "en") + "&signup=1"}>{ar ? "سوّوا حساب" : "Create an account"}</a></>;
}
