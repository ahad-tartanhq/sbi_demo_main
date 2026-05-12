"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { useJourneyPhonePreview } from "@/app/context/JourneyPhonePreviewContext";
import { useNtbConversationalLayout } from "@/app/context/NtbConversationalLayoutContext";
import { useNtbViewportFit } from "@/app/context/NtbViewportFitContext";

/** Wraps journey step content so wide “desktop” gutters collapse inside the mobile preview frame. */
export default function JourneyContentGutter({ children }: { children: React.ReactNode }) {
  const inPhone = useJourneyPhonePreview();
  const ntbConversational = useNtbConversationalLayout();
  const viewportFit = useNtbViewportFit();
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[1400px] px-2 py-4 sm:px-4 lg:py-8",
        inPhone && "max-w-full px-2 py-2 !mx-0 lg:py-2",
        ntbConversational && "max-w-full !mx-0 px-0 py-0 sm:px-0 lg:py-0",
        viewportFit && "flex h-full min-h-0 flex-1 flex-col overflow-hidden",
      )}
    >
      {children}
    </div>
  );
}
