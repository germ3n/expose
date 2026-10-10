import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { siteConfig } from "./site-config";

export const OG_SIZE = { width: 1200, height: 630 };

/** 1200x630 share image: brand corner, localized headline, domain. Shared by OG and Twitter. */
export async function ogImage(localeParam: string) {
  const locale = hasLocale(routing.locales, localeParam) ? localeParam : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "landing.hero" });
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#F4EFE6",
          padding: "72px 80px",
          position: "relative",
        }}
      >
        <div style={{ position: "absolute", top: 0, right: 0, width: 220, height: 220, display: "flex", background: "linear-gradient(225deg, #E9562C 50%, #F4EFE6 50%)" }} />
        <div style={{ fontSize: 40, fontWeight: 700, color: "#141518", display: "flex" }}>{siteConfig.name}</div>
        <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.08, letterSpacing: -2, color: "#141518", maxWidth: 940, display: "flex" }}>
          {t("title")}
        </div>
        <div style={{ fontSize: 30, color: "#5a5c63", display: "flex" }}>{t("eyebrow")}</div>
      </div>
    ),
    OG_SIZE,
  );
}
