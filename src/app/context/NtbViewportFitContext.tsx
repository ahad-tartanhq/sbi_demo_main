"use client";

import { createContext, useContext } from "react";

/** True when desktop NTB conversational uses the no-scroll viewport-locked split layout. */
const NtbViewportFitContext = createContext(false);

export const NtbViewportFitProvider = NtbViewportFitContext.Provider;

export function useNtbViewportFit(): boolean {
  return useContext(NtbViewportFitContext);
}
