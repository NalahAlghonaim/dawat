import { validDate, type Invitation } from "./invitation";

export function eventInstant(invitation: Invitation): Date | null {
  const { date, time } = invitation.facts;
  if (!validDate(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const zone = invitation.timeZone ?? "Asia/Riyadh";
  const target = Date.parse(date + "T" + time + ":00Z");
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  });
  function wallTime(timestamp: number) {
    const parts = Object.fromEntries(formatter.formatToParts(timestamp).map(part => [part.type, part.value]));
    return Date.parse(parts.year + "-" + parts.month + "-" + parts.day + "T" + parts.hour + ":" + parts.minute + ":" + parts.second + "Z");
  }
  let timestamp = target;
  for (let step = 0; step < 4; step++) timestamp += target - wallTime(timestamp);
  if (wallTime(timestamp) !== target) throw Error("event-time");
  return new Date(timestamp);
}
