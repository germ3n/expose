import {
  Plus_Jakarta_Sans,
  Geist,
  Geist_Mono,
  Playfair_Display,
  Source_Sans_3,
  Manrope,
  Inter,
  Cormorant_Garamond,
  Montserrat,
  Bodoni_Moda,
  Jost,
  DM_Serif_Display,
  DM_Sans,
  Lora,
  Lato,
} from "next/font/google";

/**
 * Platform UI fonts (DESIGN.md): Plus Jakarta Sans for display, Geist for text/data.
 * The "latin" subset covers ä ö ü ß ñ ¿ ¡ and the Spanish accents.
 */
const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["300", "400", "500", "600"],
  display: "swap",
});
const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

/**
 * Curated exposé fonts (see lib/expose/font-pairs.ts). `preload: false` so the
 * platform pages do not preload fonts they do not use.
 */
const playfair = Playfair_Display({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-playfair", style: ["normal", "italic"] });
const sourceSans = Source_Sans_3({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-source-sans" });
const manrope = Manrope({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-manrope" });
const inter = Inter({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-inter" });
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-x-cormorant",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});
const montserrat = Montserrat({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-montserrat" });
const bodoni = Bodoni_Moda({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-bodoni" });
const jost = Jost({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-jost" });
const dmSerif = DM_Serif_Display({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-dm-serif", weight: "400" });
const dmSans = DM_Sans({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-dm-sans" });
const lora = Lora({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-lora", style: ["normal", "italic"] });
const lato = Lato({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-lato", weight: ["400", "700"] });

/** All font CSS-variable classes, to be put on <html>. */
export const fontVariables = [
  plusJakarta,
  geist,
  geistMono,
  playfair,
  sourceSans,
  manrope,
  inter,
  cormorant,
  montserrat,
  bodoni,
  jost,
  dmSerif,
  dmSans,
  lora,
  lato,
]
  .map((f) => f.variable)
  .join(" ");
