import type { Guest } from "../types";

export interface Seat {
  /** The guest's name, "Name +1" for a companion, or "" for a free seat of a draft without a guest list. */
  label: string;
  group: string | null;
}

export interface Table {
  no: number;
  capacity: number;
  seats: Seat[];
}

export const DEFAULT_TABLE_SIZE = 8;

interface Party {
  seats: Seat[];
  group: string | null;
}

/** Everyone who still may come: confirmed and not yet answered (declined guests get no seat). */
export function seatedGuests(guests: Guest[]): Guest[] {
  return guests.filter((g) => g.rsvp !== "no");
}

/**
 * A draft seating chart: parties (a guest and their plus-ones) sit together, groups (family, friends, colleagues)
 * fill whole tables where they can, and larger groups run over several tables next to each other. Packing is
 * first-fit-decreasing, so tables come out nearly full. Without a guest list, `expected` empty seats are laid out.
 * The result is the same for the same input (the PDF and the preview always agree).
 */
export function seatingPlan(guests: Guest[], tableSize: number | null | undefined, expected?: number | null): Table[] {
  const size = Math.max(2, Math.min(30, Math.round(tableSize || DEFAULT_TABLE_SIZE)));
  const present = seatedGuests(guests);
  if (present.length === 0) {
    const n = Math.max(0, Math.min(2000, expected ?? 0));
    const tables: Table[] = [];
    for (let i = 0; i < n; i += size) {
      tables.push({ no: tables.length + 1, capacity: size, seats: Array.from({ length: Math.min(size, n - i) }, () => ({ label: "", group: null })) });
    }
    return tables;
  }

  // parties, by group (unnamed group last), larger groups first so they get whole tables
  const groups = new Map<string, Party[]>();
  for (const g of present) {
    const key = g.group?.trim() || "";
    const seats: Seat[] = [{ label: g.name, group: key || null }];
    for (let i = 1; i <= g.plus_ones; i++) seats.push({ label: g.plus_ones === 1 ? `${g.name} +1` : `${g.name} +${i}`, group: key || null });
    groups.set(key, [...(groups.get(key) ?? []), { seats, group: key || null }]);
  }
  const ordered = [...groups.entries()].sort((a, b) => {
    if (!a[0] !== !b[0]) return a[0] ? -1 : 1;
    const sa = a[1].reduce((n, p) => n + p.seats.length, 0);
    const sb = b[1].reduce((n, p) => n + p.seats.length, 0);
    return sb - sa || a[0].localeCompare(b[0]);
  });

  const tables: Table[] = [];
  const free = (t: Table) => t.capacity - t.seats.length;
  const newTable = () => {
    const t: Table = { no: tables.length + 1, capacity: size, seats: [] };
    tables.push(t);
    return t;
  };
  for (const [, parties] of ordered) {
    const total = parties.reduce((n, p) => n + p.seats.length, 0);
    // a group that fits one table goes to the table it fills best
    if (total <= size) {
      const best = tables.filter((t) => free(t) >= total).sort((a, b) => free(a) - free(b))[0] ?? newTable();
      for (const p of parties) best.seats.push(...p.seats);
      continue;
    }
    // a bigger group fills fresh tables in a row; its parties stay whole where they fit
    let cur = newTable();
    for (const p of [...parties].sort((a, b) => b.seats.length - a.seats.length)) {
      if (p.seats.length > size) {
        for (const s of p.seats) {
          if (free(cur) === 0) cur = newTable();
          cur.seats.push(s);
        }
        continue;
      }
      if (free(cur) < p.seats.length) cur = tables.find((t) => free(t) >= p.seats.length && t.seats.some((s) => s.group === p.group)) ?? newTable();
      cur.seats.push(...p.seats);
    }
  }
  return tables;
}

export interface GuestCounts {
  invited: number;
  yes: number;
  pending: number;
  no: number;
  /** Seats needed for everyone who may come (with plus-ones). */
  seats: number;
  dietary: { label: string; count: number }[];
}

export function guestCounts(guests: Guest[]): GuestCounts {
  const people = (g: Guest) => 1 + g.plus_ones;
  const dietary = new Map<string, number>();
  for (const g of seatedGuests(guests)) {
    const d = g.dietary?.trim();
    if (d) dietary.set(d.toLowerCase(), (dietary.get(d.toLowerCase()) ?? 0) + people(g));
  }
  return {
    invited: guests.reduce((n, g) => n + people(g), 0),
    yes: guests.filter((g) => g.rsvp === "yes").reduce((n, g) => n + people(g), 0),
    pending: guests.filter((g) => g.rsvp === "pending").reduce((n, g) => n + people(g), 0),
    no: guests.filter((g) => g.rsvp === "no").reduce((n, g) => n + people(g), 0),
    seats: seatedGuests(guests).reduce((n, g) => n + people(g), 0),
    dietary: [...dietary.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count),
  };
}
