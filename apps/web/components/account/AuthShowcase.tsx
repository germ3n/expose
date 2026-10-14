"use client";

import { CvPage } from "@/components/cv/CvPage";
import { CV_THEMES } from "@/lib/cv/themes";
import { SAMPLE_CV } from "@/lib/cv/sample";
import { PageStack } from "./PageStack";

/** The sample CV in each design, as a slowly rotating stack beside the sign-in form. */
export function AuthShowcase() {
  return (
    <PageStack
      count={CV_THEMES.length}
      render={(i) => <CvPage cv={SAMPLE_CV} themeId={CV_THEMES[i].id} language="en" />}
    />
  );
}
