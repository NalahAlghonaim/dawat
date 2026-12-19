import type { Metadata } from "next";
import { headers } from "next/headers";
import { AccountShell } from "../../components/AccountShell";

export const metadata: Metadata = { title: "الخصوصية | Privacy", alternates: { canonical: "/privacy" } };

export default async function Privacy() {
  const language = (await headers()).get("x-dawat-language") === "en" ? "en" : "ar";
  const ar = language === "ar";
  return <AccountShell language={language}>
    <article className="account-card privacy-copy">
      <h1>{ar ? "الخصوصية وبياناتك" : "Privacy and your data"}</h1>
      <p>{ar ? "نستخدم بريد الحساب لتسجيل الدخول، وتفاصيل المناسبة وصورها لإنشاء دعوتك، واسم الضيف وردّه وعدد المرافقين لإدارة الحضور." : "We use your account email for sign-in, event details and images to create your invitation, and guest names, replies and plus-one counts to manage attendance."}</p>
      <h2>{ar ? "المسودات والمشاركة" : "Drafts and sharing"}</h2>
      <p>{ar ? "المسودة تُحفظ على جهازك. عند حفظها في الحساب تُخزّن في Supabase وتتاح لصاحب الحساب. الدعوة المنشورة وتفاصيلها وصورة معاينتها عامة. شاركوا التفاصيل المناسبة للنشر فقط. قائمة الردود متاحة لصاحب الدعوة، ولكل ضيف ردّه." : "Your draft is saved on your device. Saving it to your account stores it in Supabase with owner access. Published invitations, their event details and preview images are public. Publish only details you intend to share. The host can read replies, and guests can read their own reply."}</p>
      <h2>{ar ? "قوائم الضيوف والإرسال" : "Guest lists and sending"}</h2>
      <p>{ar ? "إذا رفعتوا قائمة ضيوف نحفظ الأسماء والإيميلات وأرقام الجوال في حسابكم عشان يوصل لكل ضيف رابطه الخاص، وما يشوفها أحد غيركم. الرابط الخاص يفتح دعوة ضيف واحد ويسجّل متى فتحها وردّه. نرسل الإيميلات عن طريق Resend أو خادم البريد المضبوط للموقع، ورسائل الواتساب عن طريق WhatsApp Business من Meta إذا كانت مفعّلة، أو من جوالكم مباشرة. ارفعوا بيانات ناس يتوقعون دعوتكم بس، واحذفوا القائمة بعد المناسبة إذا ما عدتوا تحتاجونها." : "When you import a guest list we store names, emails and mobile numbers in your account so each guest gets their own link. Only you can see the list. A personal link opens one guest's invitation and records when it was opened and their reply. Emails go out through Resend or the site's mail server, and WhatsApp messages through Meta's WhatsApp Business platform when it is enabled, or straight from your own phone. Only import people who expect to hear from you, and delete the list after the event if you no longer need it."}</p>
      <h2>{ar ? "التصميم من الوصف والخدمات" : "Generation and services"}</h2>
      <p>{ar ? "إذا طلبتوا تصميم من الوصف نرسل الوصف والمراجع إلى Claude، أو Nebius عند اختياره، وإلى OpenAI عند تفعيل الصور. يعالج Supabase الحسابات والبيانات، وتستضيف Vercel الموقع. لا ترسلوا صورًا أو معلومات خاصة لا ترغبون بمشاركتها مع خدمة التوليد. إذا استخدمتوا «اكتبوها لي» نرسل عنوان المناسبة وملاحظاتكم فقط إلى Nebius Token Factory، بدون أسماء الضيوف أو أرقامهم. إذا رفعتوا ملف Excel نقرأه في جهاز مؤقت عند Luxor بدون إنترنت، ونحذف الجهاز بعد القراءة مباشرة." : "When you request generation, your brief and references are sent to Claude, or Nebius when selected, and to OpenAI when image generation is enabled. Supabase processes accounts and stored data. Vercel hosts the app. Upload only material you are comfortable sharing with the selected generation service. When you use Write it for me, only the event title and your notes go to Nebius Token Factory, never guest names or contact details. When you upload an Excel file, it is read on a temporary Luxor machine with no internet access, which is deleted straight after."}</p>
      <h2>{ar ? "الاحتفاظ والحذف" : "Retention and deletion"}</h2>
      <p>{ar ? "تبقى المسودات والدعوات والردود حتى حذفها. من حسابك يمكنك حذف دعوة أو حذف الحساب وبياناته. قد تبقى نسخ سبق تنزيلها أو صور معاينة محفوظة لدى تطبيقات المراسلة خارج سيطرتنا. نحتفظ بعدادات استخدام إجمالية لحماية ميزانية الخدمة. قد تخضع نسخ مقدّمي الخدمة الاحتياطية لدورات الاحتفاظ الخاصة بهم." : "Drafts, invitations and replies remain until deleted. In your account you can delete an invitation or your account and its data. Previously downloaded copies and previews cached by messaging apps may remain outside our control. Aggregate usage counters protect the service budget. Provider backups may follow their own retention schedules."}</p>
      <p>{ar ? "تُستخدم جلسة آمنة لتسجيل الدخول، وملف تفضيل للغة، وتخزين محلي للمسودات. الضيف الذي يرد دون حساب يستخدم جلسة مجهولة على جهازه. قد يفقد إمكانية تعديل ردّه إذا مسح بيانات المتصفح." : "The app uses a sign-in session, a language-preference cookie and local draft storage. Guests replying without an account use an anonymous session on their device. Clearing browser data may remove their ability to edit that reply."}</p>
      <a href={"/support?lang=" + language}>{ar ? "تواصلوا معنا بخصوص بياناتك" : "Contact us about your data"}</a>
    </article>
  </AccountShell>;
}
