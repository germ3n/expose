/** Energy efficiency scale with the object's class highlighted. */
export function EnergyScale({ classes, active, label }: { classes: string[]; active: string | null; label: string }) {
  if (classes.length === 0) return null;
  return (
    <div className="xp-energy-scale" role="img" aria-label={`${label}: ${active ?? ""}`}>
      {classes.map((c, i) => (
        <div
          key={c}
          data-active={c === active}
          style={{ ["--p" as string]: `${95 - (i / Math.max(1, classes.length - 1)) * 70}%` }}
        >
          {c}
        </div>
      ))}
    </div>
  );
}
