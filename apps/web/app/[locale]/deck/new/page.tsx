import { setLocale } from "@/lib/set-locale";
import { AuthGate } from "@/components/common/AuthGate";
import { NewDeck } from "@/components/deck/NewDeck";

export const metadata = { robots: { index: false } };

export default async function NewDeckPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setLocale(locale);
  return (
    <AuthGate>
      <NewDeck />
    </AuthGate>
  );
}
