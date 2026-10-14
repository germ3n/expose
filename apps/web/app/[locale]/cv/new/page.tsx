import { setLocale } from "@/lib/set-locale";
import { AuthGate } from "@/components/common/AuthGate";
import { NewCv } from "@/components/cv/NewCv";

export const metadata = { robots: { index: false } };

export default async function NewCvPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setLocale(locale);
  return (
    <AuthGate>
      <NewCv />
    </AuthGate>
  );
}
