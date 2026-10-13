import { notFound } from "next/navigation";
import { DeckView } from "@/components/deck/DeckView";
import { RenderReady } from "@/components/expose/RenderReady";
import { fetchDeckRenderData } from "@/lib/server-api";

export const dynamic = "force-dynamic";

/**
 * Internal route used by the PDF worker (headless Chromium): /render/{id}?token=...
 * Renders the deck as one 16:9 slide per landscape page. The watermark flag comes from the API.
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
  const data = await fetchDeckRenderData(id, token);
  if (!data) notFound();
  return (
    <>
      <style>{`@page { size: 1280px 720px; margin: 0; } html, body { margin: 0; padding: 0; } .d-deck { width: 1280px; }`}</style>
      <DeckView deck={data.deck} themeId={data.theme} mode="print" />
      <RenderReady />
    </>
  );
}
