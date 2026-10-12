"use client";

import { createContext, useContext, type ReactNode } from "react";

/**
 * Whether exposé pages below may load the map image from Google. Off by default, so marketing pages, thumbnails and
 * anything else shown to visitors never contact Google; switched on for the PDF renderer and, after the user's
 * consent, for the live preview.
 */
const ExternalMapsContext = createContext(false);

export function ExternalMaps({ allowed, children }: { allowed: boolean; children: ReactNode }) {
  return <ExternalMapsContext.Provider value={allowed}>{children}</ExternalMapsContext.Provider>;
}

export function useExternalMaps(): boolean {
  return useContext(ExternalMapsContext);
}
