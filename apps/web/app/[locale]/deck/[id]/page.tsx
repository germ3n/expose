import { setLocale } from "@/lib/set-locale";
import { AuthGate } from "@/components/common/AuthGate";
import { DeckWizard } from "@/components/deck/DeckWizard";

export const metadata = { robots: { index: false } };

export default async function DeckPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setLocale(locale);
  return (
    <AuthGate>
      <DeckWizard id={id} />
    </AuthGate>
  );
}
