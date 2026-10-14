import type { CSSProperties, ReactNode } from "react";
import type { KitData } from "@/lib/kit/types";
import { OUTREACH_KEYS } from "@/lib/kit/types";
import { kitLabels } from "@/lib/kit/labels";
import { themeById, themeVars } from "@/lib/cv/themes";
import "@/components/cv/cv.css";
import "./kit.css";

const has = (s?: string | null) => !!s?.trim();

export type KitPageId = "letter" | "plan" | "outreach";

/**
 * The printed application kit: cover letter, 30-60-90 day plan and the LinkedIn messages, each on its own A4 page,
 * in the design (layout, colour, fonts) of the CV the kit was made from. `pages` limits what is drawn (the editor
 * previews one page at a time); the PDF has all pages that have content.
 */
export function KitPages({
  kit,
  language,
  mode = "screen",
  pages,
}: {
  kit: KitData;
  language?: string | null;
  mode?: "screen" | "print";
  pages?: KitPageId[];
}) {
  const cv = kit.cv;
  const theme = themeById(cv?.theme);
  const l = kitLabels(language);
  const contact = cv ? ([cv.email, cv.phone, cv.location, cv.linkedin, cv.website].filter(has) as string[]) : [];
  const letter = kit.letter;
  const plan = kit.plan;
  const phases = [plan.days30, plan.days60, plan.days90].map((items) => items.filter(has));
  const messages = OUTREACH_KEYS.filter((k) => has(kit.outreach[k]));
  const show = (p: KitPageId) => !pages || pages.includes(p);

  const letterhead = (
    <header className="cv-head kit-head">
      <div className="cv-head-text">
        <h1 className="cv-name">{cv?.full_name?.trim() || " "}</h1>
        {has(cv?.title) ? <p className="cv-title">{cv!.title}</p> : null}
        {contact.length ? (
          <ul className="cv-contact">
            {contact.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        ) : null}
      </div>
    </header>
  );
  const page = (id: KitPageId, children: ReactNode) => (
    <article
      key={id}
      className="cv-page kit-page"
      data-kit={id}
      data-header={theme.header}
      data-theme={theme.id}
      data-band={theme.layout !== "single" ? "" : undefined}
    >
      {children}
    </article>
  );

  return (
    <div className="cv-frame kit-frame" data-mode={mode} style={themeVars(theme, cv?.accent, cv?.font) as CSSProperties}>
      {show("letter")
        ? page(
            "letter",
            <>
              {letterhead}
              <div className="kit-meta">
                {has(letter.recipient) ? <p className="kit-recipient">{letter.recipient}</p> : <span />}
                {has(letter.date) ? <p className="kit-date">{letter.date}</p> : null}
              </div>
              {has(letter.subject) ? <h2 className="kit-subject">{letter.subject}</h2> : null}
              <div className="kit-letter">
                {has(letter.greeting) ? <p>{letter.greeting}</p> : null}
                {letter.paragraphs.filter(has).map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
              <div className="kit-sign">
                {has(letter.closing) ? <p>{letter.closing}</p> : null}
                <p className="kit-sign-name">{cv?.full_name}</p>
              </div>
            </>,
          )
        : null}
      {show("plan") && (has(plan.focus) || phases.some((p) => p.length))
        ? page(
            "plan",
            <>
              <header className="kit-page-head">
                <p className="kit-kicker">{l.planFor(kit.role ?? "", kit.company ?? "")}</p>
                <h1 className="cv-name">{l.plan}</h1>
                {has(plan.focus) ? <p className="kit-focus">{plan.focus}</p> : null}
              </header>
              <div className="kit-phases">
                {phases.map((items, i) => (
                  <section key={i} className="kit-phase">
                    <p className="kit-phase-when">{l.phases[i]}</p>
                    <h2 className="kit-phase-name">{l.phaseNames[i]}</h2>
                    <ul>
                      {items.map((x, j) => (
                        <li key={j}>{x}</li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </>,
          )
        : null}
      {show("outreach") && messages.length
        ? page(
            "outreach",
            <>
              <header className="kit-page-head">
                <p className="kit-kicker">{l.planFor(kit.role ?? "", kit.company ?? "")}</p>
                <h1 className="cv-name">{l.outreach}</h1>
                <p className="kit-focus">{l.outreachNote}</p>
              </header>
              <div className="kit-messages">
                {messages.map((k) => (
                  <section key={k} className="kit-message">
                    <h2 className="cv-h">{l.messages[k]}</h2>
                    {kit.outreach[k]!.split(/\n+/).map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </section>
                ))}
              </div>
            </>,
          )
        : null}
    </div>
  );
}
