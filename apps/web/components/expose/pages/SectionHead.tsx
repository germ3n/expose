import { Heading } from "../Heading";

/** Title block used at the top of inner pages. */
export function SectionHead({ eyebrow, title }: { eyebrow?: string; title: string }) {
  return (
    <div className="xp-section-title">
      {eyebrow ? <span className="xp-eyebrow">{eyebrow}</span> : null}
      <Heading as="h2" className="xp-title">{title}</Heading>
    </div>
  );
}
