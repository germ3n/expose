import {
  Poppins,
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
  Fira_Sans_Condensed,
  Barlow_Condensed,
  Outfit,
  Fraunces,
  Libre_Baskerville,
  Work_Sans,
  Instrument_Serif,
  Figtree,
  Sora,
  Syne,
  Bricolage_Grotesque,
  Space_Grotesk,
  Archivo_Narrow,
  Marcellus,
  Newsreader,
  EB_Garamond,
} from "next/font/google";

/**
 * Platform UI fonts (DESIGN.md): Poppins for display and text, Geist Mono for data.
 * The "latin" subset covers ä ö ü ß ñ ¿ ¡ and the Spanish accents.
 */
const poppins = Poppins({
  subsets: ["latin"],
  variable: "--font-poppins",
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});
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

/** Additional faces for generated designs (see lib/expose/font-catalog.ts). */
const firaCond = Fira_Sans_Condensed({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-fira-cond", weight: ["300", "400", "500", "600", "700"] });
const barlowCond = Barlow_Condensed({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-barlow-cond", weight: ["300", "400", "500", "600", "700"] });
const outfit = Outfit({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-outfit" });
const fraunces = Fraunces({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-fraunces" });
const baskerville = Libre_Baskerville({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-baskerville", weight: ["400", "700"] });
const workSans = Work_Sans({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-work-sans" });
const instrument = Instrument_Serif({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-instrument", weight: "400" });

const figtree = Figtree({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-figtree" });
const sora = Sora({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-sora" });
const syne = Syne({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-syne" });
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-bricolage" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-space-grotesk" });
const archivoNarrow = Archivo_Narrow({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-archivo-narrow" });
const marcellus = Marcellus({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-marcellus", weight: "400" });
const newsreader = Newsreader({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-newsreader" });
const ebGaramond = EB_Garamond({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-x-eb-garamond" });

/** All font CSS-variable classes, to be put on <html>. */
export const fontVariables = [
  poppins,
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
  firaCond,
  barlowCond,
  outfit,
  fraunces,
  baskerville,
  workSans,
  instrument,
  figtree,
  sora,
  syne,
  bricolage,
  spaceGrotesk,
  archivoNarrow,
  marcellus,
  newsreader,
  ebGaramond,
]
  .map((f) => f.variable)
  .join(" ");
