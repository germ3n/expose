import { Poppins, Geist_Mono } from "next/font/google";
import { designFontVariables } from "./fonts-design";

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

/** All font CSS-variable classes, to be put on <html>. */
export const fontVariables = [
  poppins,
  geistMono,
]
  .map((f) => f.variable)
  .concat(designFontVariables)
  .join(" ");
