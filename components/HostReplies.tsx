"use client";
import { useEffect, useState } from "react";
import type { Language } from "../lib/invitation";
import { supabase } from "../lib/supabase/browser";

type Reply = { user_id: string; name: string; attending: boolean; plus_ones: number; updated_at: string };
const pageSize = 25;

export function HostReplies({ id, language, revision }: { id: string; language: Language; revision: number }) {
  const ar = language === "ar";
  const [filter, setFilter] = useState<"all" | "yes" | "no">("all");
  const [page, setPage] = useState(0);
  const [counts, setCounts] = useState({ all: 0, yes: 0, guests: 0 });
  const [rows, setRows] = useState<Reply[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  useEffect(() => {
    let alive = true;
    async function read() {
      setStatus("loading");
      const client = supabase();
      if (!client) throw Error("connection");
      let query = client.from("rsvps").select("user_id,name,attending,plus_ones,updated_at").eq("invitation_id", id);
      if (filter !== "all") query = query.eq("attending", filter === "yes");
      const [list, totals] = await Promise.all([
        query.order("updated_at", { ascending: false }).order("user_id").range(page * pageSize, (page + 1) * pageSize - 1),
        client.rpc("host_reply_totals", { p_invitation: id }),
      ]);
      if (list.error || totals.error) throw Error("replies");
      if (!alive) return;
      if (!list.data.length && page > 0) { setPage(0); return; }
      setCounts(totals.data);
      setRows(list.data);
      setStatus("ready");
    }
    read().catch(() => { if (alive) setStatus("failed"); });
    return () => { alive = false; };
  }, [id, revision, filter, page]);
  const number = (n: number) => n.toLocaleString(ar ? "ar-SA" : "en-GB");
  const choices = [
    { key: "all", label: ar ? "الكل" : "All", count: counts.all },
    { key: "yes", label: ar ? "الحضور" : "Attending", count: counts.yes },
    { key: "no", label: ar ? "المعتذرون" : "Declined", count: counts.all - counts.yes },
  ] as const;
  const count = choices.find(choice => choice.key === filter)!.count;
  return <div className="host-replies">
    {status === "ready" && <p>{ar ? "إجمالي الحضور مع المرافقين" : "Guests including plus-ones"} · {number(counts.guests)}</p>}
    <div className="reply-filters" role="group" aria-label={ar ? "تصفية الردود" : "Filter replies"}>
      {choices.map(choice => <button key={choice.key} aria-pressed={filter === choice.key} onClick={() => {
        setPage(0); setFilter(choice.key);
      }}>{choice.label}{status === "ready" ? " · " + number(choice.count) : ""}</button>)}
    </div>
    {status === "loading" ? <p role="status">{ar ? "جارٍ تحميل الردود…" : "Loading replies…"}</p>
      : status === "failed" ? <p role="alert">{ar ? "تعذّر تحميل الردود. استخدم زر التحديث للمحاولة مجددًا." : "Replies could not be loaded. Select Refresh to try again."}</p>
      : !rows.length ? <p>{count === 0 && counts.all === 0 ? (ar ? "لا توجد ردود حتى الآن." : "No replies yet.")
        : (ar ? "لا توجد ردود بهذا الاختيار." : "No replies match this filter.")}</p>
      : <ul className="reply-list">{rows.map(reply => <li key={reply.user_id}>
        <bdi>{reply.name}{reply.attending && reply.plus_ones ? " +" + reply.plus_ones : ""}</bdi><span>{reply.attending ? (ar ? "سيحضر" : "Attending") : (ar ? "اعتذر" : "Declined")}</span>
      </li>)}</ul>}
    {status === "ready" && count > pageSize && <div className="account-actions">
      <button disabled={page === 0} onClick={() => setPage(page - 1)}>{ar ? "السابق" : "Previous"}</button>
      <span>{number(page + 1)} / {number(Math.ceil(count / pageSize))}</span>
      <button disabled={(page + 1) * pageSize >= count} onClick={() => setPage(page + 1)}>{ar ? "التالي" : "Next"}</button>
    </div>}
  </div>;
}
