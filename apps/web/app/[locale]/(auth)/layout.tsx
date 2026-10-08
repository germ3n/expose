import type { ReactNode } from "react";
import { setLocale } from "@/lib/set-locale";
import { AuthShell } from "@/components/account/AuthShell";

export default async function AuthLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setLocale(locale);
  return <AuthShell>{children}</AuthShell>;
}
