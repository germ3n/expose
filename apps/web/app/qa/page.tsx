import { notFound } from "next/navigation";
import { Harness } from "./Harness";

export const dynamic = "force-dynamic";

/**
 * Design QA harness: renders generated designs as whole brochures with a set of content fixtures and measures
 * every page for layout defects. Driven by apps/api/scripts/qa_designs.py. Only served when the web app is
 * started with QA_HARNESS=1; otherwise the route does not exist.
 */
export default function QaPage() {
  if (process.env.QA_HARNESS !== "1") notFound();
  return <Harness />;
}
