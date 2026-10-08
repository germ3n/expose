import type de from "./messages/de.json";

declare module "next-intl" {
  interface AppConfig {
    Locale: "de" | "en" | "es";
    Messages: typeof de;
  }
}
