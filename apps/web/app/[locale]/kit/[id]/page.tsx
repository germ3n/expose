import { setLocale } from "@/lib/set-locale";
import { AuthGate } from "@/components/common/AuthGate";
import { KitEditor } from "@/components/kit/KitEditor";

export const metadata = { robots: { index: false } };

export default async function KitEditorPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setLocale(locale);
  return (
    <AuthGate>
      <KitEditor id={id} />
    </AuthGate>
  );
}
