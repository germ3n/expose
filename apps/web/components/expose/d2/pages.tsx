import type { CSSProperties } from "react";
import type { ExposeFile } from "@/lib/types";
import type { ExposeModel } from "@/lib/expose/model";
import { CATEGORY_COLOR_VAR } from "@/lib/categories";
import { qrPath } from "@/lib/expose/wifi";
import { Heading } from "../Heading";
import { Photo } from "../Photo";
import { BrokerMark } from "../BrokerMark";
import { ExposeMap } from "../ExposeMap";
import { Frame } from "./Frame";
import { ContentPage, FactList, Ph, Stats } from "./parts";
import { leadAndBody, lengthClass, pageDesign, pickPhoto } from "./helpers";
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
              {model.bookLabel}
              {place ? ` · ${place}` : ""}
            </span>
            <Heading as="h1" className="x2-c-title" data-b="title">
              {title}
            </Heading>
          </div>
          <div className="x2-c-bottom">
            <div className="x2-c-rule" />
            {model.stats.length > 0 ? (
              <div className="x2-c-facts" data-b="stats">
                {model.stats.map((f) => (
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

/* ---------- essentials (facts) ---------- */
export function Facts({ model, pageNo, total, watermark }: Common) {
  const { tx } = model;
  const pd = pageDesign(model, pageNo);
  const b = budgetOf(pd);
  // the Wi-Fi card is budgeted like the price block of the brochure, plus its QR code
  const need = factsNeed(pd, b, { facts: model.facts.length, stats: model.stats.length, price: !!model.wifi }) + (model.wifi ? 22 : 0);
  const photo = pd.pages.compose !== "overlay" && need + b.photo > b.body ? null : pickPhoto(model, pageNo);
  return (
    <ContentPage
      model={model}
      kind="facts"
      pageNo={pageNo}
      total={total}
      watermark={watermark}
      label={tx("sections.facts")}
      eyebrow={model.title || model.bookLabel}
      title={tx("sections.facts")}
      photo={photo}
      chapter
    >
      {model.wifi ? (
        <div data-b="wifi">
          <WifiCard model={model} />
        </div>
      ) : null}
      <Stats stats={model.stats} />
      <FactList facts={model.facts} />
    </ContentPage>
  );
}

function WifiCard({ model }: { model: ExposeModel }) {
  const { tx } = model;
  const wifi = model.wifi!;
  const qr = qrPath(wifi.qr);
  return (
    <div className="x2-wifi">
      <div className="x2-wifi-text">
        <span className="x2-price-label">{tx("labels.wifi")}</span>
        <dl>
          <div>
            <dt>{tx("labels.wifi_name")}</dt>
            <dd>{wifi.name}</dd>
          </div>
          {wifi.password ? (
            <div>
              <dt>{tx("labels.wifi_password")}</dt>
              <dd className="x2-wifi-pass" style={{ "--n": (wifi.password.length * headingWidth(model.design)).toFixed(1) } as CSSProperties}>
                {wifi.password}
              </dd>
            </div>
          ) : null}
        </dl>
      </div>
      <figure className="x2-wifi-qr">
        <svg viewBox={`-2 -2 ${qr.size + 4} ${qr.size + 4}`} role="img" aria-label={tx("misc.wifi_scan")} shapeRendering="crispEdges">
          <rect x={-2} y={-2} width={qr.size + 4} height={qr.size + 4} fill="#fff" />
          <path d={qr.d} fill="#000" />
        </svg>
        <figcaption>{tx("misc.wifi_scan")}</figcaption>
      </figure>
    </div>
  );
}

/* ---------- arrival & departure ---------- */
export function Arrival({ model, pageNo, total, watermark, part }: Common & { part: "both" | "in" | "out" }) {
  const { tx } = model;
  const showIn = part !== "out" && (model.checkinLine || model.checkinNotes);
  const showOut = part !== "in" && (model.checkoutLine || model.checkoutNotes);
  const notes = (part === "in" ? model.checkinNotes?.length : part === "out" ? model.checkoutNotes?.length : (model.checkinNotes?.length ?? 0) + (model.checkoutNotes?.length ?? 0)) ?? 0;
  const pd = pageDesign(model, pageNo);
  const photo = notes < 700 || pd.pages.compose === "overlay" ? pickPhoto(model, pageNo + 3) : null;
  const title = part === "out" ? tx("sections.departure") : tx("sections.arrival");
  const block = (key: "checkin" | "checkout", line: string | null, text: string | null) => (
    <div className="x2-block x2-step" data-b={key}>
      <h3 className="x2-h3">
        {tx(`labels.${key}`)}
        {line ? <span className="x2-step-time">{line}</span> : null}
      </h3>
      {text ? (
        <div className="x2-text">
          {text.split(/\n+/).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      ) : null}
    </div>
  );
  return (
    <ContentPage
      model={model}
      kind="arrival"
      pageNo={pageNo}
      total={total}
      watermark={watermark}
      label={title}
      eyebrow={model.title || model.bookLabel}
      title={title}
      photo={photo}
      chapter={part !== "out"}
      fill={notes < 300 ? "sparse" : undefined}
    >
      {showIn ? block("checkin", model.checkinLine, model.checkinNotes) : null}
      {showOut ? block("checkout", model.checkoutLine, model.checkoutNotes) : null}
    </ContentPage>
  );
}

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
      eyebrow={model.title || model.bookLabel}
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
  const features = fr ? model.rules.slice(fr[0], fr[1]) : model.rules;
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
      eyebrow={model.title || model.bookLabel}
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
      <TitleOnly model={model} pageNo={pageNo} eyebrow={model.title || model.bookLabel} title={tx("sections.gallery")} />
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
      <TitleOnly model={model} pageNo={pageNo} eyebrow={model.title || model.bookLabel} title={tx("sections.floorplan")} />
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
      <TitleOnly model={model} pageNo={pageNo} eyebrow={place || model.title || model.bookLabel} title={tx("sections.location")} />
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

/* ---------- the host's favourite places ---------- */
export function Picks({ model, pageNo, total, watermark, range }: Common & { range: [number, number] }) {
  const { tx } = model;
  const picks = model.picks.slice(range[0], range[1]);
  const chars = picks.reduce((n, p) => n + p.name.length + (p.note?.length ?? 0), 0);
  const pd = pageDesign(model, pageNo);
  const photo = (picks.length <= 3 && chars < 600) || pd.pages.compose === "overlay" ? pickPhoto(model, pageNo + 4) : null;
  return (
    <ContentPage
      model={model}
      kind="picks"
      pageNo={pageNo}
      total={total}
      watermark={watermark}
      label={tx("sections.picks")}
      eyebrow={model.cityLine || model.title || model.bookLabel}
      title={tx("sections.picks")}
      photo={photo}
      chapter={range[0] === 0}
      fill={picks.length <= 3 && chars < 400 ? "sparse" : undefined}
    >
      <ol className="x2-picks" data-b="picks">
        {picks.map((p) => (
          <li key={p.no} className="x2-pick">
            <span className="x2-pick-no">{String(p.no).padStart(2, "0")}</span>
            <div>
              <span className="x2-pick-cat">{p.categoryLabel}</span>
              <Heading as="h3" className="x2-pick-name">
                {p.name}
              </Heading>
              {p.note ? <p>{p.note}</p> : null}
            </div>
          </li>
        ))}
      </ol>
    </ContentPage>
  );
}

/* ---------- contact ---------- */
export function Contact({ model, pageNo, total, watermark }: Common) {
  const { tx, brand } = model;
  const rows: [string, string | null][] = [
    [tx("misc.phone"), brand.phone],
    [tx("misc.email"), brand.email],
    [tx("misc.web"), brand.website],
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
        <div className="x2-emergency" data-b="emergency">
          <h3 className="x2-h3">{tx("sections.emergency")}</h3>
          <dl className="x2-contact-list">
            <div>
              <dt>{tx("labels.emergency")}</dt>
              <dd>{model.emergency}</dd>
            </div>
            {model.nearestHealth.map((h) => (
              <div key={h.name}>
                <dt>{h.distance}</dt>
                <dd>{h.name}</dd>
              </div>
            ))}
          </dl>
        </div>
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
