import { supabase } from "./supabase/browser";

// Visitors without an account get a guest session, so they can try everything before signing up.
// Guests have small limits (5 guests, 5 emails). Making an account later keeps their work.
export async function currentHost(startGuest = true) {
  const client = supabase();
  if (!client) return null;
  let { data: { user } } = await client.auth.getUser();
  if (!user && startGuest) {
    const result = await client.auth.signInAnonymously();
    if (result.error) return null;
    user = result.data.user;
  }
  return user ? { id: user.id, email: user.email ?? "", guest: !!user.is_anonymous } : null;
}

export const isGuestLimit = (error: unknown) => /guest_trial_limit|guest_limit_reached/.test(
  error && typeof error === "object" && "message" in error ? String(error.message) : String(error ?? ""));

export function guestLimitText(ar: boolean) {
  return ar ? "هذا حد التجربة بدون حساب. سوّوا حساب مجاني وتنفتح لكم كل المزايا، وشغلكم يبقى."
    : "That's the limit for trying Dawat without an account. Create a free account to keep going. Your work stays.";
}
