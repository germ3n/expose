"use client";

import { createContext, useContext, type ComponentProps } from "react";

const DemoContext = createContext(false);

/** Wraps sample (demo) exposés shown on marketing pages so their titles are not part of the page outline. */
export const DemoProvider = DemoContext.Provider;

/**
 * Heading of an exposé page. In a real exposé/PDF it renders the given h1-h3. Inside the demo pages on the
 * landing page and gallery it renders a plain div, so the marketing page keeps exactly one h1 and a clean outline.
 */
export function Heading({ as: Tag, ...props }: { as: "h1" | "h2" | "h3" } & ComponentProps<"h1">) {
  const demo = useContext(DemoContext);
  if (demo) return <div data-xp-h={Tag} {...props} />;
  return <Tag {...props} />;
}
