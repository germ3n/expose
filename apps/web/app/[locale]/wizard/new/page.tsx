import { setLocale } from "@/lib/set-locale";
import { NewDraft } from "@/components/account/NewDraft";
import { AuthGate } from "@/components/common/AuthGate";

export const metadata = { robots: { index: false } };

export default async function NewWizardPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ style?: string; design?: string }>;
}) {
  const { locale } = await params;
  setLocale(locale);
  const { style, design } = await searchParams;
  // the gate also holds back unverified users, so no draft is created before the e-mail is confirmed
  return (
    <AuthGate>
      <NewDraft style={style} design={design} />
    </AuthGate>
  );
}
