import { supabase } from "./supabase/browser";
import { saveFile } from "./export";

export async function exportGuestCsv(id: string) {
  const records: string[][] = [["Name", "Response", "Plus ones", "Party size", "Updated at"]];
  function cell(value: string) {
    const safe = /^[\s]*[=+\-@]/.test(value) ? "'" + value : value;
    return '"' + safe.replaceAll('"', '""') + '"';
  }
  const client = supabase();
  if (!client) throw Error("connection");
  let cursor = "";
  while (true) {
    let query = client.from("rsvps").select("name,attending,plus_ones,updated_at,user_id")
      .eq("invitation_id", id).order("user_id").limit(500);
    if (cursor) query = query.gt("user_id", cursor);
    const result = await query;
    if (result.error) throw result.error;
    for (const row of result.data) records.push([
      row.name, row.attending ? "Attending" : "Declined", String(row.plus_ones),
      String(row.attending ? 1 + row.plus_ones : 0), row.updated_at,
    ]);
    if (result.data.length < 500) break;
    cursor = result.data[result.data.length - 1].user_id;
  }
  saveFile(new Blob(["\uFEFF" + records.map(row => row.map(cell).join(",")).join("\r\n")], {
    type: "text/csv;charset=utf-8",
  }), "guest-list.csv");
}
