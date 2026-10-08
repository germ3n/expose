import { notFound } from "next/navigation";
import { ExposeDocument } from "@/components/expose/ExposeDocument";
import { RenderReady } from "@/components/expose/RenderReady";
import { fetchRenderData } from "@/lib/server-api";

export const dynamic = "force-dynamic";

/**
 * Internal route used by the PDF worker (headless Chromium): /render/{id}?token=...
 * Renders exactly the same template as the preview. The watermark flag comes from the API.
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
  const data = await fetchRenderData(id, token);
  if (!data) notFound();
  const { preview, region } = data;
  return (
    <>
      <style>{`@page { size: A4; margin: 0; } html, body { margin: 0; padding: 0; } @media print { .xp-page { box-shadow: none !important; } }`}</style>
      <ExposeDocument
        expose={preview.expose}
        region={region}
        brand={preview.brand}
        watermark={preview.watermark !== false}
        mode="print"
      />
      <RenderReady />
    </>
  );
}
