import { describe, expect, it } from "vitest";
import { guestCounts, seatingPlan } from "@/lib/expose/seating";
import type { Guest } from "@/lib/types";

let n = 0;
const guest = (name: string, group: string | null, plus_ones = 0, rsvp: Guest["rsvp"] = "yes", dietary: string | null = null): Guest => ({
  id: String(++n), name, group, plus_ones, rsvp, dietary, email: null, note: null, source: "manual", updated_at: "",
});

describe("seating plan", () => {
  it("keeps parties and small groups together and leaves declined guests out", () => {
    const tables = seatingPlan(
      [guest("Anna", "Family", 1), guest("Ben", "Family"), guest("Cleo", "Friends"), guest("Dan", "Friends", 0, "no"), guest("Eva", "Friends")],
      4,
    );
    const labels = tables.map((t) => t.seats.map((s) => s.label));
    expect(labels).toContainEqual(["Anna", "Anna +1", "Ben"]);
    expect(labels.flat()).not.toContain("Dan");
    expect(labels.flat().sort()).toEqual(["Anna", "Anna +1", "Ben", "Cleo", "Eva"]);
    expect(tables.every((t) => t.seats.length <= 4)).toBe(true);
  });

  it("runs a big group over neighbouring tables and packs the rest tightly", () => {
    const family = Array.from({ length: 11 }, (_, i) => guest(`F${i}`, "Family"));
    const tables = seatingPlan([...family, guest("X", null), guest("Y", "Work"), guest("Z", "Work")], 8);
    expect(tables[0].seats.every((s) => s.group === "Family")).toBe(true);
    expect(tables[1].seats.filter((s) => s.group === "Family").length).toBe(3);
    expect(tables.length).toBe(2); // 14 people on 2 tables of 8
  });

  it("lays out empty seats from the expected number when there is no guest list yet", () => {
    const tables = seatingPlan([], 10, 23);
    expect(tables.map((t) => t.seats.length)).toEqual([10, 10, 3]);
    expect(seatingPlan([], 10, null)).toEqual([]);
  });

  it("counts answers, seats and dietary needs", () => {
    const c = guestCounts([guest("A", null, 1, "yes", "Vegan"), guest("B", null, 0, "pending", "vegan"), guest("C", null, 2, "no")]);
    expect(c).toMatchObject({ invited: 6, yes: 2, pending: 1, no: 3, seats: 3 });
    expect(c.dietary).toEqual([{ label: "vegan", count: 3 }]);
  });
});
