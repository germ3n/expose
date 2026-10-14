import { setLocale } from "@/lib/set-locale";
import { AuthGate } from "@/components/common/AuthGate";
import { CvWizard } from "@/components/cv/CvWizard";

export const metadata = { robots: { index: false } };

export default async function CvEditorPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setLocale(locale);
  return (
    <AuthGate>
      <CvWizard id={id} />
    </AuthGate>
  );
}
