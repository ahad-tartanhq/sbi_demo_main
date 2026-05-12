"use client";

import { createContext, useContext } from "react";

/** When true, journey steps render inside the conversational shell (hide redundant step chrome, e.g. StepCard pill). */
const NtbConversationalLayoutContext = createContext(false);

export const NtbConversationalLayoutProvider = NtbConversationalLayoutContext.Provider;

export function useNtbConversationalLayout() {
  return useContext(NtbConversationalLayoutContext);
}
