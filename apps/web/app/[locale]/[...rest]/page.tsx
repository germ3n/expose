import { notFound } from "next/navigation";

/** Any path under a valid locale that has no page: render the translated 404 (app/[locale]/not-found.tsx). */
export default function CatchAll() {
  notFound();
}
