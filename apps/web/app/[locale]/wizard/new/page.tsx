import { setLocale } from "@/lib/set-locale";
import { NewDraft } from "@/components/account/NewDraft";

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
  return <NewDraft style={style} design={design} />;
}
