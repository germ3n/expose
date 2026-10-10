import { ogImage } from "@/lib/og";

export const alt = "expose.ai";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return ogImage(locale);
}
