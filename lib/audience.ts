import { nameKey, personKeys } from "./guest-import";

// Works out who an invitation goes to when a host picks one or more guest lists:
// repeats are merged, shared numbers and names are flagged, and people the channel can't reach are named.

export type Person = {
  prefix: string | null; full_name: string; first_name: string | null; last_name: string | null;
  email: string | null; phone: string | null; allowed_plus_ones?: number | null;
};
export type Contact = Person & { id: string; list_id: string };
export type InvitedGuest = Person & { id: string; contact_id?: string | null; sent_at: string | null };
export type Source = { id: string; name: string; people: (Contact | InvitedGuest)[] };
export type Channel = "email" | "whatsapp" | "links";

export type Entry = {
  person: Person; contactId: string | null; guest: InvitedGuest | null; sources: string[]; copies: number;
};
export type Plan = {
  picked: number;               // rows across the chosen lists, before repeats are merged
  people: Entry[];              // everyone, once
  repeats: Entry[];             // people who appeared more than once
  sharedContact: { value: string; names: string[] }[];
  sameName: { name: string; count: number }[];
  unreachable: Entry[];         // no email for email, no number for automatic WhatsApp
  chooseChat: Entry[];          // WhatsApp one by one without a number: the host picks the chat
  alreadySent: Entry[];         // skipped unless the host chooses to send again
  recipients: Entry[];
  toAdd: Entry[];               // not yet on this invitation
};

const isContact = (p: Contact | InvitedGuest): p is Contact => "list_id" in p;

export function planSend(sources: Source[], invited: InvitedGuest[], channel: Channel, options: { automaticWhatsApp: boolean; resend: boolean }): Plan {
  const entries: Entry[] = [];
  const byKey = new Map<string, Entry>();
  const byContact = new Map<string, Entry>();
  let picked = 0;
  const known = new Map<string, InvitedGuest>();
  const knownContact = new Map<string, InvitedGuest>();
  for (const guest of invited) {
    personKeys(guest).forEach(key => known.set(key, guest));
    if (guest.contact_id) knownContact.set(guest.contact_id, guest);
  }
  for (const source of sources) {
    for (const row of source.people) {
      picked++;
      const keys = personKeys(row);
      const contactId = isContact(row) ? row.id : row.contact_id ?? null;
      const guestRow = isContact(row) ? null : row;
      const match = (contactId && byContact.get(contactId)) || keys.map(key => byKey.get(key)).find(Boolean)
        || (guestRow && entries.find(e => e.guest?.id === guestRow.id));
      if (match) {
        match.copies++;
        if (!match.sources.includes(source.name)) match.sources.push(source.name);
        // Fill gaps from the second copy, such as an email the first copy lacked.
        match.person = { ...match.person, email: match.person.email ?? row.email, phone: match.person.phone ?? row.phone, prefix: match.person.prefix ?? row.prefix };
        keys.forEach(key => byKey.set(key, match));
        if (contactId) byContact.set(contactId, match);
        continue;
      }
      const guest = guestRow ?? (contactId ? knownContact.get(contactId) : undefined) ?? keys.map(key => known.get(key)).find(Boolean) ?? null;
      // A list row carries the host's latest details, so they win over an older copy on the invitation.
      const person: Person = guest && guest !== row
        ? { ...guest, prefix: row.prefix ?? guest.prefix, full_name: row.full_name, first_name: row.first_name ?? guest.first_name,
            last_name: row.last_name ?? guest.last_name, email: row.email ?? guest.email, phone: row.phone ?? guest.phone }
        : row;
      const entry: Entry = { person, contactId, guest, sources: [source.name], copies: 1 };
      entries.push(entry);
      keys.forEach(key => byKey.set(key, entry));
      if (contactId) byContact.set(contactId, entry);
    }
  }
  const shared = new Map<string, Set<string>>();
  const names = new Map<string, { name: string; count: number }>();
  for (const entry of entries) {
    for (const value of [entry.person.email, entry.person.phone]) {
      if (!value) continue;
      const set = shared.get(value) ?? new Set<string>();
      set.add(entry.person.full_name); shared.set(value, set);
    }
    const key = nameKey(entry.person.full_name);
    const seen = names.get(key) ?? { name: entry.person.full_name, count: 0 };
    seen.count++; names.set(key, seen);
  }
  const reachable = (e: Entry) => channel === "links" ? true
    : channel === "email" ? !!e.person.email
    : options.automaticWhatsApp ? !!e.person.phone : true;
  const alreadySent = entries.filter(e => e.guest?.sent_at);
  const unreachable = entries.filter(e => !reachable(e));
  const recipients = entries.filter(e => reachable(e) && (options.resend || !e.guest?.sent_at || channel === "links"));
  return {
    picked,
    people: entries,
    repeats: entries.filter(e => e.copies > 1),
    sharedContact: [...shared].filter(([, set]) => set.size > 1).map(([value, set]) => ({ value, names: [...set] })),
    sameName: [...names.values()].filter(n => n.count > 1),
    unreachable,
    chooseChat: channel === "whatsapp" && !options.automaticWhatsApp ? recipients.filter(e => !e.person.phone) : [],
    alreadySent: channel === "links" ? [] : alreadySent,
    recipients,
    toAdd: entries.filter(e => !e.guest),
  };
}
