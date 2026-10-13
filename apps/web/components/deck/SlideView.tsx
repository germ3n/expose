import type { Slide } from "@/lib/deck/types";
import { SLIDE_LABEL } from "@/lib/deck/types";

/**
 * One 16:9 slide. A single layout system across all types: a kicker (section label), a big headline, and a content
 * area that adapts to what the slide has — metrics become big-number cards, bullets a list, body a paragraph. The
 * cover is the one special case. Colours and fonts come from the theme CSS vars on the deck root (lib/deck/themes).
 */
export function SlideView({ slide, index, total, company }: { slide: Slide; index: number; total: number; company?: string | null }) {
  if (slide.type === "cover") return <Cover slide={slide} company={company} />;

  const label = SLIDE_LABEL[slide.type];
  const hasMetrics = !!slide.metrics?.length;
  const hasBullets = !!slide.bullets?.length;

  return (
    <section className="d-slide" data-type={slide.type}>
      <header className="d-kicker">
        <span className="d-dot" />
        {label}
      </header>
      <h2 className="d-headline">{slide.headline || label}</h2>
      {slide.subhead ? <p className="d-subhead">{slide.subhead}</p> : null}

      <div className="d-content">
        {hasMetrics ? (
          <div className="d-metrics" data-n={Math.min(slide.metrics!.length, 4)}>
            {slide.metrics!.slice(0, 6).map((m, i) => (
              <div key={i} className="d-metric">
                <span className="d-metric-value">{m.value}</span>
                <span className="d-metric-label">{m.label}</span>
              </div>
            ))}
          </div>
        ) : null}
        {hasBullets ? (
          <ul className="d-bullets">
            {slide.bullets!.slice(0, 6).map((b, i) => (
              <li key={i}>
                <span className="d-bullet-mark" />
                {b}
              </li>
            ))}
          </ul>
        ) : null}
        {slide.body && !hasBullets ? <p className="d-body">{slide.body}</p> : null}
      </div>

      <footer className="d-foot">
        <span>{company}</span>
        <span>
          {index + 1} / {total}
        </span>
      </footer>
    </section>
  );
}

function Cover({ slide, company }: { slide: Slide; company?: string | null }) {
  return (
    <section className="d-slide d-cover" data-type="cover">
      <div className="d-cover-mark" />
      <div className="d-cover-main">
        <h1 className="d-cover-company">{slide.headline || company || "Company"}</h1>
        {slide.subhead ? <p className="d-cover-tagline">{slide.subhead}</p> : null}
      </div>
    </section>
  );
}
