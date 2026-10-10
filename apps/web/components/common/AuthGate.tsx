"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useMe } from "@/lib/queries";
import { Skeleton } from "@/components/ui/skeleton";
import { VerifyEmailRequired } from "./VerifyEmailRequired";

/**
 * Client-side guard for the signed-in area: redirects to the login page (with `next`)
 * when the API says the user is not authenticated, and holds back unverified users.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const me = useMe();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (me.isSuccess && me.data === null) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [me.isSuccess, me.data, router, pathname]);

  if (!me.isSuccess || me.data === null) {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 p-6" aria-busy="true">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }
  if (!me.data.email_verified) return <VerifyEmailRequired email={me.data.email} />;
  return <>{children}</>;
}
