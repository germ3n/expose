import { setLocale } from "@/lib/set-locale";
import { AuthGate } from "@/components/common/AuthGate";
import { NewKit } from "@/components/kit/NewKit";

export const metadata = { robots: { index: false } };

export default async function NewKitPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setLocale(locale);
  return (
    <AuthGate>
      <NewKit />
    </AuthGate>
  );
}
