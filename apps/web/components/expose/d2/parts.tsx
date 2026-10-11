import type { ReactNode } from "react";
import type { ExposeModel, Fact } from "@/lib/expose/model";
import { Heading } from "../Heading";
import { Photo } from "../Photo";
import { Frame } from "./Frame";
import { chapterNumber, pageDesign } from "./helpers";

interface Common {
  model: ExposeModel;
  pageNo: number;
  total: number;
  watermark: boolean;
}

export function TitleBlock({ eyebrow, title, no }: { eyebrow?: string | null; title: string; no?: string | null }) {
  return (
    <header className="x2-titleblock" data-b="title">
      {no ? <span className="x2-no">{no}</span> : null}
      <div>
        {eyebrow ? <span className="x2-eyebrow">{eyebrow}</span> : null}
        <Heading as="h2" className="x2-title">
          {title}
        </Heading>
      </div>
    </header>
  );
}

export function Ph({ src, className, b = "photo" }: { src: string | null; className?: string; b?: string }) {
  return (
    <div className={`x2-photo ${className ?? ""}`} data-b={b}>
      <Photo src={src} />
    </div>
  );
}

/**
 * A text-led inner page: title block at the top (always the same place and size), then the page family's photo
 * (band under the title, column beside the text, or closing the page) and the content.
 */
export function ContentPage({
  model,
  kind,
  pageNo,
  total,
  watermark,
  label,
  eyebrow,
  title,
  photo = null,
  chapter = false,
  fill,
  children,
}: Common & {
  kind: Parameters<typeof Frame>[0]["kind"];
  label: string;
  eyebrow?: string | null;
  title: string;
  photo?: string | null;
  chapter?: boolean;
  /** "sparse": little content, so the page sets it larger instead of leaving a hole. */
  fill?: "sparse";
  children: ReactNode;
}) {
  const d = pageDesign(model, pageNo);
  const compose = d.pages.compose;
  const no = chapter && d.frame.title === "number" ? chapterNumber(model, pageNo) : null;
  return (
    <Frame
      model={model}
      kind={kind}
      pageNo={pageNo}
      total={total}
      watermark={watermark}
      label={label}
      side={compose === "split" && photo ? <Ph src={photo} className="x2-side" /> : null}
      backdrop={
        compose === "overlay" ? (
          <>
            <div className="x2-photo x2-bg" aria-hidden="true">
              <Photo src={photo} />
            </div>
            <div className="x2-shape x2-shape-a" aria-hidden="true" />
            <div className="x2-shape x2-shape-b" aria-hidden="true" />
          </>
        ) : null
      }
    >
      <TitleBlock eyebrow={eyebrow} title={title} no={no} />
      {compose === "hero" && photo ? <Ph src={photo} className="x2-band" /> : null}
      <div className="x2-content x2-flow" data-fill={fill}>
        {children}
      </div>
      {compose === "statement" && photo ? <Ph src={photo} className="x2-foot-photo" /> : null}
    </Frame>
  );
}

export function Stats({ stats }: { stats: Fact[] }) {
  if (stats.length === 0) return null;
  return (
    <div className="x2-stats" data-b="stats">
      {stats.map((s) => (
        <div key={s.key} className="x2-stat">
          <b>{s.value}</b>
          <span>{s.label}</span>
        </div>
      ))}
    </div>
  );
}

export function FactList({ facts, b = "facts" }: { facts: Fact[]; b?: string }) {
  if (facts.length === 0) return null;
  return (
    <dl className="x2-facts" data-b={b}>
      {facts.map((f) => (
        <div key={f.key} className="x2-fact">
          <dt>{f.label}</dt>
          <dd>{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}
