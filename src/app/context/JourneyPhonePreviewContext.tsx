"use client";

import React, { createContext, useContext } from "react";

/** True when the journey is rendered inside the AgentLayout “mobile” device frame (not the real phone viewport). */
const JourneyPhonePreviewContext = createContext<boolean>(false);

export function JourneyPhonePreviewProvider({ children }: { children: React.ReactNode }) {
  return <JourneyPhonePreviewContext.Provider value={true}>{children}</JourneyPhonePreviewContext.Provider>;
}

export function useJourneyPhonePreview(): boolean {
  return useContext(JourneyPhonePreviewContext);
}
