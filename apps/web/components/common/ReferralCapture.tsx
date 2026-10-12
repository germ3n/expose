"use client";

import { useEffect } from "react";
import { useReferralConsent } from "@/lib/analytics";
import { captureReferral, forgetReferralCookie, persistReferral } from "@/lib/referral";

/** Remembers the affiliate code of the landing URL; stores it as a cookie only with the visitor's consent. */
export function ReferralCapture() {
  const consent = useReferralConsent();
  useEffect(() => {
    captureReferral();
    if (consent === "granted") persistReferral();
    else if (consent === "denied") forgetReferralCookie();
  }, [consent]);
  return null;
}
