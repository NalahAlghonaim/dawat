import { supabase } from "./supabase/browser";
import { saveFile } from "./export";
import { personalPath, shareOrigin } from "./site";

// Everyone on one invitation: guests with personal links, then replies that came through the shared link.
export async function exportGuestCsv(id: string) {
  const records: string[][] = [["Name", "Email", "Phone", "Source", "Sent", "Opened", "Response", "Plus ones", "Party size", "Personal link"]];
  function cell(value: string) {
    const safe = /^[\s]*[=+\-@]/.test(value) ? "'" + value : value;
    return '"' + safe.replaceAll('"', '""') + '"';
  }
  const client = supabase();
  if (!client) throw Error("connection");
  const guests = await client.from("guests").select("prefix,full_name,email,phone,token,sent_at,sent_via,opened_at,attending,plus_ones,replied_at")
    .eq("invitation_id", id).order("created_at").order("id").limit(2000);
  if (guests.error) throw guests.error;
  const origin = shareOrigin();
  for (const g of guests.data) records.push([
    [g.prefix, g.full_name].filter(Boolean).join(" "), g.email ?? "", g.phone ?? "", "Personal link",
    g.sent_at ? (g.sent_via ?? "yes") + " " + g.sent_at : "", g.opened_at ?? "",
    g.replied_at ? (g.attending ? "Attending" : "Declined") : "No reply", String(g.plus_ones),
    String(g.attending ? 1 + g.plus_ones : 0), origin + personalPath(g.token),
  ]);
  let cursor = "";
  while (true) {
    let query = client.from("rsvps").select("name,attending,plus_ones,updated_at,user_id")
      .eq("invitation_id", id).order("user_id").limit(500);
    if (cursor) query = query.gt("user_id", cursor);
    const result = await query;
    if (result.error) throw result.error;
    for (const row of result.data) records.push([
      row.name, "", "", "Shared link", "", "", row.attending ? "Attending" : "Declined", String(row.plus_ones),
      String(row.attending ? 1 + row.plus_ones : 0), "",
    ]);
    if (result.data.length < 500) break;
    cursor = result.data[result.data.length - 1].user_id;
  }
  saveFile(new Blob(["﻿" + records.map(row => row.map(cell).join(",")).join("\r\n")], {
    type: "text/csv;charset=utf-8",
  }), "guest-list.csv");
}
