import type { CSSProperties, ReactNode } from "react";
import type { CvData, Education, Experience } from "@/lib/cv/types";
import { cvLabels, type CvLabels } from "@/lib/cv/labels";
import { themeById, themeVars } from "@/lib/cv/themes";
import "./cv.css";

const has = (s?: string | null) => !!s?.trim();
const join = (parts: (string | null | undefined)[], sep: string) => parts.filter(has).join(sep);
const dates = (e: Experience | Education) => join([e.start, e.end], " – ");

/**
 * The CV on an A4 page. `mode="print"` is the Chromium -> PDF render (real A4, flows onto further pages);
 * `mode="screen"` is the live preview, scaled to its column. Empty rows and empty sections are not drawn.
 * Layout, colours and fonts come from the theme (lib/cv/themes); headings are in the CV's own language.
 */
export function CvPage({
  cv,
  themeId,
  language,
  photoUrl,
  mode = "screen",
}: {
  cv: CvData;
  themeId?: string | null;
  language?: string | null;
  /** The portrait, when there is one (the editor and the PDF renderer authorise it differently). */
  photoUrl?: string | null;
  mode?: "screen" | "print";
}) {
  const theme = themeById(themeId);
  const l = cvLabels(language);
  const contact = [cv.email, cv.phone, cv.location, cv.website, cv.linkedin].filter(has) as string[];
  const experience = cv.experience.filter((e) => has(e.role) || has(e.company));
  const education = cv.education.filter((e) => has(e.degree) || has(e.school));
  const skills = cv.skills.map((g) => ({ ...g, items: g.items.filter(has).map((i) => i.trim()) })).filter((g) => g.items.length);
  const languages = cv.languages.filter((x) => has(x.name));
  const extras = cv.extras.filter((x) => has(x.title));
  const sidebar = theme.layout !== "single"; // contact, skills and languages go into the side column

  // a plain <img>: the page is also printed by headless Chromium, which must load the file as it is
  const photo = photoUrl ? <img className="cv-photo" src={photoUrl} alt="" /> : null;

  const head = (
    <header className="cv-head" data-photo={photo && !sidebar ? "" : undefined}>
      <div className="cv-head-text">
        <h1 className="cv-name">{cv.full_name?.trim() || " "}</h1>
        {has(cv.title) ? <p className="cv-title">{cv.title}</p> : null}
        {!sidebar && contact.length ? (
          <ul className="cv-contact">
            {contact.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        ) : null}
      </div>
      {sidebar ? null : photo}
    </header>
  );

  const main = (
    <>
      {has(cv.summary) ? (
        <Block title={l.summary}>
          <p className="cv-summary">{cv.summary}</p>
        </Block>
      ) : null}
      {experience.length ? (
        <Block title={l.experience}>
          {experience.map((e, i) => (
            <Entry key={i} title={e.role} org={join([e.company, e.location], ", ")} when={dates(e)}>
              {e.bullets?.some(has) ? (
                <ul className="cv-bullets">
                  {e.bullets.filter(has).map((b, j) => (
                    <li key={j}>{b}</li>
                  ))}
                </ul>
              ) : null}
            </Entry>
          ))}
        </Block>
      ) : null}
      {education.length ? (
        <Block title={l.education}>
          {education.map((e, i) => (
            <Entry key={i} title={e.degree} org={join([e.school, e.location], ", ")} when={dates(e)}>
              {has(e.details) ? <p className="cv-detail">{e.details}</p> : null}
            </Entry>
          ))}
        </Block>
      ) : null}
      {!sidebar ? <Skills l={l} skills={skills} /> : null}
      {!sidebar ? <Languages l={l} languages={languages} /> : null}
      {extras.length ? (
        <Block title={l.extras}>
          <ul className="cv-extras">
            {extras.map((x, i) => (
              <li key={i}>
                <strong>{x.title}</strong>
                {has(x.detail) ? <span> · {x.detail}</span> : null}
              </li>
            ))}
          </ul>
        </Block>
      ) : null}
    </>
  );

  return (
    <div className="cv-frame" data-mode={mode} style={themeVars(theme, cv.accent, cv.font) as CSSProperties}>
      <article className="cv-page" data-layout={theme.layout} data-side={sidebar ? "" : undefined} data-header={theme.header} data-theme={theme.id}>
        {sidebar ? (
          <>
            <aside className="cv-side">
              {photo}
              {contact.length ? (
                <Block title={l.contact}>
                  <ul className="cv-contact">
                    {contact.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </Block>
              ) : null}
              <Skills l={l} skills={skills} />
              <Languages l={l} languages={languages} />
            </aside>
            <div className="cv-main">
              {head}
              {main}
            </div>
          </>
        ) : (
          <div className="cv-main">
            {head}
            {main}
          </div>
        )}
      </article>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="cv-block">
      <h2 className="cv-h">{title}</h2>
      {children}
    </section>
  );
}

function Entry({ title, org, when, children }: { title?: string | null; org: string; when: string; children?: ReactNode }) {
  return (
    <div className="cv-entry">
      <div className="cv-entry-top">
        <span className="cv-entry-title">{has(title) ? title : org}</span>
        {when ? <span className="cv-when">{when}</span> : null}
      </div>
      {has(title) && org ? <p className="cv-org">{org}</p> : null}
      {children}
    </div>
  );
}

function Skills({ l, skills }: { l: CvLabels; skills: { name?: string | null; items: string[] }[] }) {
  if (!skills.length) return null;
  return (
    <Block title={l.skills}>
      <dl className="cv-skills">
        {skills.map((g, i) => (
          <div key={i}>
            {has(g.name) ? <dt>{g.name}</dt> : null}
            <dd>{g.items.join(", ")}</dd>
          </div>
        ))}
      </dl>
    </Block>
  );
}

function Languages({ l, languages }: { l: CvLabels; languages: { name: string; level?: string | null }[] }) {
  if (!languages.length) return null;
  return (
    <Block title={l.languages}>
      <ul className="cv-langs">
        {languages.map((x, i) => (
          <li key={i}>
            <span>{x.name}</span>
            {has(x.level) ? <span className="cv-level">{x.level}</span> : null}
          </li>
        ))}
      </ul>
    </Block>
  );
}
