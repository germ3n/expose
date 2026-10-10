import type { ReactNode } from "react";
import { setLocale } from "@/lib/set-locale";
import { AppHeader } from "@/components/common/AppHeader";
import { AuthGate } from "@/components/common/AuthGate";
import { VerifyEmailBanner } from "@/components/common/VerifyEmailBanner";

export const metadata = { robots: { index: false, follow: false } };

export default async function AppLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setLocale(locale);
  return (
    <>
      <AppHeader />
      <main id="main" className="mx-auto w-full max-w-[var(--container-max)] px-4 py-8 sm:px-6 sm:py-10">
        <AuthGate>
          <VerifyEmailBanner />
          {children}
        </AuthGate>
      </main>
    </>
  );
}
