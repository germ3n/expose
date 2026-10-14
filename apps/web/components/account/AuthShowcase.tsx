"use client";

import { useLocale } from "next-intl";
import { examplesFor } from "@/lib/demo/examples";
import { ExamplePage } from "@/components/marketing/ExamplePage";
import { BrochureStack } from "./BrochureStack";

const COUNT = 8;

/** The brochures beside the sign-in / register form: covers of real examples, the visitor's language first. */
export function AuthShowcase() {
  const covers = examplesFor(useLocale()).slice(0, COUNT);
  return <BrochureStack count={covers.length} render={(i) => <ExamplePage page={{ slug: covers[i].slug, page: 1 }} shadow={false} className="size-full" eager={i < 3} />} />;
}
