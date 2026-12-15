"use client";
import { AccountShell, useAccountLanguage } from "../../components/AccountShell";
import { GuestBook } from "../../components/guests/GuestBook";
import "../account/host.css";

export default function Guests() {
  const { language, t } = useAccountLanguage();
  return <AccountShell language={language}>
    <div className="host-heading">
      <div><p className="eyebrow">{t("مساحتك الخاصة", "Your workspace")}</p><h1>{t("قوائم الضيوف", "Guest lists")}</h1>
        <p className="host-description">{t("رتّبوا ضيوفكم في قوائم، وأرسلوا أي دعوة لقائمة وحدة أو أكثر.", "Group your guests into lists, then send any invitation to one list or several.")}</p></div>
    </div>
    <GuestBook language={language} />
  </AccountShell>;
}
