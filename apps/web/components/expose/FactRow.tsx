import type { Fact } from "@/lib/expose/model";

/** Compact row of key figures (cover): value on top, small caps label below. */
export function FactRow({ facts }: { facts: Fact[] }) {
  if (facts.length === 0) return null;
  return (
    <div className="xp-factrow">
      {facts.map((f) => (
        <div key={f.key}>
          <b>{f.value}</b>
          <span>{f.label}</span>
        </div>
      ))}
    </div>
  );
}
