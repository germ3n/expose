import type { CSSProperties } from "react";
import type { ExposeFile } from "@/lib/types";
import type { ExposeModel } from "@/lib/expose/model";
import { CATEGORY_COLOR_VAR } from "@/lib/categories";
import { Heading } from "../Heading";
import { Photo } from "../Photo";
import { PriceBlock } from "../PriceBlock";
import { BrokerMark } from "../BrokerMark";
import { EnergyScale } from "../EnergyScale";
import { ExposeMap } from "../ExposeMap";
import { Frame } from "./Frame";
import { ContentPage, FactList, Ph, Stats } from "./parts";
import { leadAndBody, lengthClass, pageDesign, pickPhoto, pickStats } from "./helpers";
import { budgetOf, descriptionCapacity, factsNeed, featuresNeed, headingWidth, leadScale, mapHeight, sparseFeatures } from "@/lib/expose/budget";

interface Common {
  model: ExposeModel;
  pageNo: number;
  total: number;
  watermark: boolean;
}

/* ---------- cover ---------- */
export function Cover({ model, pageNo, total, watermark }: Common) {
  const d = model.design!;
  const place = model.hideAddress ? model.cityLine : model.addressLine;
  const title = model.title || model.tx("misc.no_data");
  const photo2 = d.cover.variant === "type" ? (model.coverUrl ?? model.photoUrls[0] ?? null) : model.coverUrl;
  return (
    <Frame
      model={model}
      kind="cover"
      pageNo={pageNo}
      total={total}
      watermark={watermark}
      chrome={false}
      raw
      extra={{ "data-variant": d.cover.variant }}
    >
      <div className="x2-cover" data-variant={d.cover.variant} data-tone={d.cover.tone} data-align={d.cover.align} data-len={lengthClass(title, headingWidth(d))}>
        <div className="x2-c-photo" data-b="photo">
          <Photo src={photo2} />
        </div>
        <div className="x2-c-text">
          <div className="x2-c-top">
            <span className="x2-c-eyebrow" data-b="eyebrow">
              {model.marketingLabel}
              {place ? ` · ${place}` : ""}
            </span>
            <Heading as="h1" className="x2-c-title" data-b="title">
              {title}
            </Heading>
          </div>
          <div className="x2-c-bottom">
            <div className="x2-c-rule" />
            {model.price ? (
              <div className="x2-c-price" data-b="price" style={{ "--n": (model.price.length * headingWidth(d)).toFixed(1) } as CSSProperties}>
                {model.price}
              </div>
            ) : null}
            {model.coverFacts.length > 0 ? (
              <div className="x2-c-facts" data-b="stats">
                {model.coverFacts.map((f) => (
                  <div key={f.key}>
                    <b>{f.value}</b>
                    <span>{f.label}</span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
        {d.cover.mark !== false && (model.brand.logoUrl || model.brand.company || model.brand.name) ? (
          <div className="x2-c-mark" data-b="mark">
            <BrokerMark brand={model.brand} />
          </div>
        ) : null}
      </div>
    </Frame>
  );
}

/* ---------- facts ---------- */
export function Facts({ model, pageNo, total, watermark }: Common) {
  const { tx } = model;
  const { stats, rest } = pickStats(model);
  const pd = pageDesign(model, pageNo);
  const b = budgetOf(pd);
  const need = factsNeed(pd, b, { facts: rest.length, stats: stats.length, price: !!model.price });
  const photo = pd.pages.compose !== "overlay" && need + b.photo > b.body ? null : pickPhoto(model, pageNo);
  return (
    <ContentPage
      model={model}
      kind="facts"
      pageNo={pageNo}
      total={total}
      watermark={watermark}
      label={tx("sections.facts")}
      eyebrow={model.marketingLabel}
      title={tx("sections.facts")}
      photo={photo}
      chapter
    >
      {model.price ? (
        <div data-b="price">
          <PriceBlockX2 model={model} />
        </div>
      ) : null}
      <Stats stats={stats} />
      <FactList facts={rest} />
    </ContentPage>
  );
}

function PriceBlockX2({ model }: { model: ExposeModel }) {
  return (
    <div className="x2-price">
      <span className="x2-price-label">{model.priceLabel}</span>
      <span className="x2-price-value" style={{ "--n": ((model.price ?? "").length * headingWidth(model.design!)).toFixed(1) } as CSSProperties}>
        {model.price}
      </span>
      {model.priceSuffix ? <span className="x2-price-suffix">{model.priceSuffix}</span> : null}
    </div>
  );
}
void PriceBlock;

/* ---------- description ---------- */
export function Description({ model, pageNo, total, watermark, text, part }: Common & { text: string; part: number }) {
  const { tx } = model;
  const { lead, body } = leadAndBody(text);
  const pd = pageDesign(model, pageNo);
  const b = budgetOf(pd);
  // overlay pages always carry their photo: it is the page background, not a block that competes for room
  const leadChars = lead?.length ?? 0;
  const photoOk = pd.pages.compose === "overlay" || (part === 0 && text.length <= descriptionCapacity(pd, b, true, leadChars));
  return (
    <ContentPage
      model={model}
      kind="description"
      pageNo={pageNo}
      total={total}
      watermark={watermark}
      label={tx("sections.description")}
      eyebrow={model.title || model.marketingLabel}
      title={tx("sections.description")}
      photo={photoOk ? pickPhoto(model, pageNo + 1) : null}
      chapter={part === 0}
      fill={part === 0 && text.length < descriptionCapacity(pd, b, photoOk, leadChars) * 0.4 ? "sparse" : undefined}
    >
      {lead ? (
        <p className="x2-lead" data-b="lead" style={{ "--lead-k": leadScale(pd, leadChars).toFixed(3) } as CSSProperties}>
          {lead}
        </p>
      ) : null}
      <div className="x2-text" data-b="body">
        {body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </ContentPage>
  );
}

/* ---------- features ---------- */
export function Features({
  model, pageNo, total, watermark, features: fr, extra: xr,
}: Common & { features?: [number, number]; extra?: [number, number] }) {
  const { tx } = model;
  const pd = pageDesign(model, pageNo);
  const b = budgetOf(pd);
  // long lists run over several pages: this page shows its share
  const features = fr ? model.features.slice(fr[0], fr[1]) : model.features;
  const extra = xr ? model.extra.slice(xr[0], xr[1]) : model.extra;
  const need = featuresNeed(pd, b, features, extra);
  const photo = pd.pages.compose !== "overlay" && need + b.photo > b.body ? null : pickPhoto(model, pageNo + 2);
  return (
    <ContentPage
      model={model}
      kind="features"
      pageNo={pageNo}
      total={total}
      watermark={watermark}
      label={tx("sections.features")}
      eyebrow={model.title || model.marketingLabel}
      title={tx("sections.features")}
      photo={photo}
      chapter
      fill={sparseFeatures(features.length, extra.length) ? "sparse" : undefined}
    >
      {features.length > 0 ? (
        <ul className="x2-features" data-b="features">
          {features.map((f, i) => (
            <li key={`${f}-${i}`}>{f}</li>
          ))}
        </ul>
      ) : null}
      {extra.length > 0 ? (
        <div className="x2-extra" data-b="details">
          <h3 className="x2-h3">{tx("sections.details")}</h3>
          <FactList facts={extra} b="extras" />
        </div>
      ) : null}
    </ContentPage>
  );
}

/* ---------- gallery ---------- */
export function Gallery({ model, pageNo, total, watermark, files }: Common & { files: ExposeFile[] }) {
  const { tx } = model;
  return (
    <Frame model={model} kind="gallery" pageNo={pageNo} total={total} watermark={watermark} label={tx("sections.gallery")}>
      <TitleOnly model={model} pageNo={pageNo} eyebrow={model.title || model.marketingLabel} title={tx("sections.gallery")} />
      <div className="x2-gallery" data-n={Math.min(files.length, 4)} data-b="gallery">
        {files.map((f) => (
          <figure key={f.id}>
            <Photo src={f.url} />
          </figure>
        ))}
      </div>
    </Frame>
  );
}

import { TitleBlock } from "./parts";
import { chapterNumber } from "./helpers";

function TitleOnly({ model, pageNo, eyebrow, title }: { model: ExposeModel; pageNo: number; eyebrow?: string | null; title: string }) {
  const no = model.design!.frame.title === "number" ? chapterNumber(model, pageNo) : null;
  return <TitleBlock eyebrow={eyebrow} title={title} no={no} />;
}

/* ---------- floor plan ---------- */
export function Floorplan({ model, pageNo, total, watermark, file }: Common & { file: ExposeFile }) {
  const { tx } = model;
  return (
    <Frame model={model} kind="floorplan" pageNo={pageNo} total={total} watermark={watermark} label={tx("sections.floorplan")}>
      <TitleOnly model={model} pageNo={pageNo} eyebrow={model.title || model.marketingLabel} title={tx("sections.floorplan")} />
      <div className="x2-plan" data-b="plan">
        <div className="x2-plan-frame">
          { }
          <img src={file.url} alt="" draggable={false} crossOrigin="anonymous" />
        </div>
        <p className="x2-note">{tx("misc.floorplan_note")}</p>
      </div>
    </Frame>
  );
}

/* ---------- location ---------- */
export function Location({
  model, pageNo, total, watermark, region, text, part = 0,
}: Common & { region?: string; text?: string | null; part?: number }) {
  const { tx } = model;
  const place = model.hideAddress ? model.cityLine : model.addressLine;
  // `text` undefined: the whole location text (no pagination); a continuation page carries text only
  const shown = text === undefined ? model.locationText : text;
  const location = part === 0 ? model.location : null;
  const groups = part === 0 ? model.locationGroups : [];
  return (
    <Frame model={model} kind="location" pageNo={pageNo} total={total} watermark={watermark} label={tx("sections.location")}>
      <TitleOnly model={model} pageNo={pageNo} eyebrow={place || model.title || model.marketingLabel} title={tx("sections.location")} />
      {location ? (
        <div className="x2-map" data-b="map" style={{ minHeight: `${mapHeight(shown?.length ?? 0, groups.length)}mm` }}>
          <div className="xp-map">
            <ExposeMap
              location={location}
              hideAddress={model.hideAddress}
              language={tx.lang}
              region={region}
              credit={tx("misc.map_attribution")}
              approxLabel={tx("misc.map_approx")}
            />
          </div>
        </div>
      ) : null}
      {shown ? (
        <p className="x2-text" data-b="body" style={{ columnWidth: "78mm" }}>
          {shown}
        </p>
      ) : null}
      {groups.length > 0 ? (
        <div className="x2-groups" data-b="groups">
          {groups.map((g) => (
            <div key={g.key} className="x2-group">
              <Heading as="h3">
                <span className="xp-dot" style={{ background: CATEGORY_COLOR_VAR[g.key] }} />
                {g.label}
              </Heading>
              <ul>
                {g.items.map((i, idx) => (
                  <li key={idx}>
                    <span>{i.name}</span>
                    <span>{i.distance}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : null}
    </Frame>
  );
}

/* ---------- legal ---------- */
export function Legal({ model, pageNo, total, watermark }: Common) {
  const { tx, energy } = model;
  const rows = energy
    ? ([
        [tx("labels.energy_certificate_type"), energy.certificateType],
        [tx("labels.energy_value"), energy.value],
        [tx("labels.energy_carrier"), energy.carrier],
        [tx("labels.energy_class"), energy.cls],
      ].filter((r) => !!r[1]) as [string, string][])
    : [];
  return (
    <Frame model={model} kind="legal" pageNo={pageNo} total={total} watermark={watermark} label={tx("sections.legal")}>
      <TitleBlockPlain eyebrow={model.title || model.marketingLabel} title={tx("sections.legal")} />
      {energy ? (
        <div className="x2-block" data-b="energy">
          <h3 className="x2-h3">{tx("sections.energy")}</h3>
          {model.energyClasses.length > 0 && energy.cls ? (
            <EnergyScale classes={model.energyClasses} active={energy.cls} label={tx("misc.energy_scale")} />
          ) : null}
          <dl className="x2-facts">
            {rows.map(([label, value]) => (
              <div key={label} className="x2-fact">
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
      {model.commission ? (
        <div className="x2-block" data-b="commission">
          <h3 className="x2-h3">{tx("sections.commission")}</h3>
          <p>{model.commission}</p>
        </div>
      ) : null}
      {model.legalNote ? (
        <p className="x2-legal-text" data-b="legal">
          {model.legalNote}
        </p>
      ) : null}
      {model.brand.imprint ? (
        <p className="x2-legal-text" data-b="imprint">
          {model.brand.imprint}
        </p>
      ) : null}
    </Frame>
  );
}

function TitleBlockPlain({ eyebrow, title }: { eyebrow?: string | null; title: string }) {
  return <TitleBlock eyebrow={eyebrow} title={title} no={null} />;
}

/* ---------- contact ---------- */
export function Contact({ model, pageNo, total, watermark }: Common) {
  const { tx, brand } = model;
  const rows: [string, string | null][] = [
    [tx("misc.phone"), brand.phone],
    [tx("misc.email"), brand.email],
    [tx("misc.web"), brand.website],
    [tx("labels.address"), brand.address],
  ];
  return (
    <Frame model={model} kind="contact" pageNo={pageNo} total={total} watermark={watermark} label={tx("sections.contact")} tone="dark">
      <div className="x2-content x2-contact">
        <span className="x2-eyebrow" data-b="eyebrow">
          {tx("sections.contact")}
        </span>
        <div className="x2-person" data-b="person">
          {brand.photoUrl ? (
            <div className="xp-avatar">
              <Photo src={brand.photoUrl} />
            </div>
          ) : null}
          <div>
            <Heading as="h2" className="x2-title">
              {brand.name || brand.company || tx("misc.no_data")}
            </Heading>
            {brand.name && brand.company ? <p style={{ color: "var(--d-muted)", marginTop: "1.5mm" }}>{brand.company}</p> : null}
          </div>
        </div>
        {/* a long personal line is set smaller so the contact details below keep their place */}
        <p
          className="x2-lead"
          data-b="lead"
          style={{ maxWidth: "130mm", fontSize: (model.contactText?.length ?? 0) > 220 ? "calc(var(--d-lead) * 0.8)" : undefined }}
        >
          {model.contactText ?? tx("misc.contact_intro")}
        </p>
        <dl className="x2-contact-list" data-b="contact">
          {rows
            .filter((r): r is [string, string] => !!r[1])
            .map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
        </dl>
        <div data-b="mark" style={{ marginTop: "auto" }}>
          <BrokerMark brand={brand} />
        </div>
      </div>
    </Frame>
  );
}

/* ---------- rhythm pages ---------- */
export function Statement({ model, pageNo, total, watermark, text }: Common & { text: string }) {
  const q = text.length < 70 ? "xl" : text.length < 120 ? "lg" : text.length < 180 ? "md" : "sm";
  return (
    <Frame model={model} kind="statement" pageNo={pageNo} total={total} watermark={watermark} tone="dark" label={model.title}>
      <div className="x2-content x2-statement" data-q={q}>
        <span className="x2-qmark" aria-hidden="true">
          “
        </span>
        <blockquote className="x2-quote" data-b="quote">
          {text}
        </blockquote>
        <p className="x2-attrib">{model.title}</p>
      </div>
    </Frame>
  );
}

export function PhotoPage({ model, pageNo, total, watermark, url, caption }: Common & { url: string; caption: string | null }) {
  return (
    <Frame model={model} kind="photo" pageNo={pageNo} total={total} watermark={watermark} raw label={model.title}>
      <div className="x2-photo x2-fullphoto" data-b="photo">
        <Photo src={url} />
      </div>
      {caption ? (
        <p className="x2-caption" data-b="caption">
          {caption}
        </p>
      ) : null}
    </Frame>
  );
}

export function Opener({
  model, pageNo, total, watermark, title, number, url, text,
}: Common & { title: string; number: string; url: string | null; text: string | null }) {
  return (
    <Frame model={model} kind="opener" pageNo={pageNo} total={total} watermark={watermark} raw label={model.title}>
      <div className="x2-photo x2-fullphoto" data-b="photo">
        <Photo src={url} />
      </div>
      <div className="x2-opener" data-b="title">
        <span className="x2-no">{number}</span>
        <Heading as="h2" className="x2-title">
          {title}
        </Heading>
        {text ? <p>{text}</p> : null}
      </div>
    </Frame>
  );
}

void Ph;
