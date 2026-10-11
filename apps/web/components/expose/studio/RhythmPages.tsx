import type { ExposeModel } from "@/lib/expose/model";
import { ExposePage } from "../ExposePage";
import { Heading } from "../Heading";
import { Photo } from "../Photo";
import { StudioChrome } from "./parts";

interface Common {
  model: ExposeModel;
  pageNo: number;
  total: number;
  watermark: boolean;
}

/** A single sentence of the description set as a statement on a colour field. */
export function StatementPage({ model, pageNo, total, watermark, text }: Common & { text: string }) {
  return (
    <ExposePage model={model} kind="statement" pageNo={pageNo} total={total} watermark={watermark} bare shape>
      <div className="xs xs-statement" data-qsize={text.length < 70 ? "xl" : text.length < 120 ? "lg" : text.length < 180 ? "md" : "sm"}>
        <span className="xs-quote-mark" aria-hidden="true">
          “
        </span>
        <blockquote>{text}</blockquote>
        <p className="xs-attribution">{model.title}</p>
        <StudioChrome model={model} pageNo={pageNo} total={total} head={false} light />
      </div>
    </ExposePage>
  );
}

/** Full-bleed photograph with a quiet caption: a breather between text pages. */
export function PhotoPage({ model, pageNo, total, watermark, url, caption }: Common & { url: string; caption: string | null }) {
  return (
    <ExposePage model={model} kind="photo" pageNo={pageNo} total={total} watermark={watermark} bare shape>
      <div className="xs xs-photopage">
        <div className="xs-photo">
          <Photo src={url} />
        </div>
        {caption ? <p className="xs-caption">{caption}</p> : null}
        <StudioChrome model={model} pageNo={pageNo} total={total} head={false} light />
      </div>
    </ExposePage>
  );
}

/** Chapter opener: photograph, big number and title. */
export function OpenerPage({
  model, pageNo, total, watermark, title, number, url, text,
}: Common & { title: string; number: string; url: string | null; text: string | null }) {
  return (
    <ExposePage model={model} kind="opener" pageNo={pageNo} total={total} watermark={watermark} bare shape>
      <div className="xs xs-opener">
        <div className="xs-photo">
          <Photo src={url} />
        </div>
        <div className="xs-opener-text">
          <span className="xs-count">{number}</span>
          <Heading as="h2" className="xs-title">
            {title}
          </Heading>
          {text ? <p>{text}</p> : null}
        </div>
        <StudioChrome model={model} pageNo={pageNo} total={total} head={false} light />
      </div>
    </ExposePage>
  );
}
