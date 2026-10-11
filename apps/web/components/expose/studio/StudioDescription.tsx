import type { ExposeModel } from "@/lib/expose/model";
import { ExposePage } from "../ExposePage";
import { Heading } from "../Heading";
import { Figure, StudioChrome, composeOf, leadAndBody, pickPhoto } from "./parts";

interface Props {
  model: ExposeModel;
  pageNo: number;
  total: number;
  watermark: boolean;
  text: string;
}

/** Description page: lead paragraph set large, body in columns, supported by a photo. */
export function StudioDescription({ model, pageNo, total, watermark, text }: Props) {
  const { tx } = model;
  const photo = pickPhoto(model, pageNo + 1);
  const variant = composeOf(model, !!photo);
  const { lead, body } = leadAndBody(text);
  const size = text.length < 420 ? "lg" : text.length < 900 ? "md" : "sm";
  const quoteLen = (lead ?? body[0] ?? "").length;
  const quoteSize = quoteLen < 70 ? "xl" : quoteLen < 130 ? "lg" : quoteLen < 190 ? "md" : "sm";
  const title = (
    <div className="xs-head">
      <span className="xp-eyebrow">{model.marketingLabel}</span>
      <Heading as="h2" className="xs-title">
        {tx("sections.description")}
      </Heading>
    </div>
  );
  return (
    <ExposePage model={model} kind="description" pageNo={pageNo} total={total} watermark={watermark} bare shape>
      <div className="xs xs-desc" data-variant={variant} data-photo={photo ? "yes" : "no"} data-size={size}>
        {variant === "statement" ? (
          <>
            <div className="xs-quote" data-qsize={quoteSize}>
              <span className="xs-quote-mark" aria-hidden="true">
                “
              </span>
              <p>{lead ?? body[0]}</p>
            </div>
            <div className="xs-main">
              {title}
              <div className="xs-body">
                {(lead ? body : body.slice(1)).map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </div>
            {photo ? <Figure src={photo} className="xs-quote-photo" /> : null}
          </>
        ) : (
          <>
            {photo ? <Figure src={photo} /> : null}
            <div className="xs-main">
              {title}
              {lead ? <p className="xs-lead">{lead}</p> : null}
              <div className="xs-body">
                {body.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </div>
          </>
        )}
        <StudioChrome model={model} pageNo={pageNo} total={total} label={tx("sections.description")} head={variant === "statement" ? false : variant === "split"} light={variant === "statement"} />
      </div>
    </ExposePage>
  );
}
