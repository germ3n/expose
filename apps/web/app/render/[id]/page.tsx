import { notFound } from "next/navigation";
import { CvPage } from "@/components/cv/CvPage";
import { RenderReady } from "@/components/cv/RenderReady";
import { fetchCvRenderData } from "@/lib/server-api";

export const dynamic = "force-dynamic";

/**
 * Internal route used by the PDF worker (headless Chromium): /render/{id}?token=...
 * Renders the CV on A4; longer CVs flow onto further pages.
 */
export default async function RenderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { id } = await params;
  const { token } = await searchParams;
  if (!token) notFound();
  const data = await fetchCvRenderData(id, token);
  if (!data) notFound();
  return (
    <>
      <style>{`@page { size: A4; margin: 0; } html, body { margin: 0; padding: 0; background: #fff; } .cv-frame { width: 210mm; }`}</style>
      <CvPage cv={data.cv} themeId={data.theme} language={data.language} photoUrl={data.photo_url} mode="print" />
      <RenderReady />
    </>
  );
}
