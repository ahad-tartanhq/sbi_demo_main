import React from "react";
import { cn } from "@/lib/utils";
import { useNtbConversationalLayout } from "@/app/context/NtbConversationalLayoutContext";
import { useJourneyPhonePreview } from "@/app/context/JourneyPhonePreviewContext";
import { useNtbViewportFit } from "@/app/context/NtbViewportFitContext";

interface StepCardProps {
    children: React.ReactNode;
    maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl" | "5xl" | "6xl" | "7xl" | "full";
    step?: string;
    className?: string;
    noPadding?: boolean;
}

const MAX_WIDTH_CLASS: Record<string, string> = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
    "2xl": "max-w-2xl",
    "3xl": "max-w-3xl",
    "4xl": "max-w-4xl",
    "5xl": "max-w-5xl",
    "6xl": "max-w-6xl",
    "7xl": "max-w-7xl",
    full: "max-w-full",
};

export default function StepCard({ children, maxWidth = "6xl", step, className, noPadding }: StepCardProps) {
    const hideStepPill = useNtbConversationalLayout();
    const inPhone = useJourneyPhonePreview();
    const viewportFit = useNtbViewportFit();
    const maxClass = inPhone || hideStepPill ? "max-w-full" : (MAX_WIDTH_CLASS[maxWidth] || MAX_WIDTH_CLASS["6xl"]);
    return (
        <div className={cn("mx-auto w-full h-full min-h-0", maxClass, viewportFit && "flex min-h-0 flex-col")}>
            <div
                className={cn(
                    "enterprise-card w-full",
                    inPhone && "rounded-xl px-3 py-4 sm:px-4",
                    viewportFit && "!p-4 !px-4 !py-4 sm:!px-5 sm:!py-5",
                    noPadding && "p-0",
                    className,
                )}
            >
                {step && !hideStepPill && (
                    <div
                        className="step-progress-pill mb-5 inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider"
                        style={{ backgroundColor: "var(--primary-bank)", color: "white" }}
                        aria-label={`Current step: ${step}`}
                    >
                        {step}
                    </div>
                )}
                <div className={cn(viewportFit ? "space-y-3" : "space-y-6", viewportFit && "min-h-0 overflow-hidden")}>
                    {children}
                </div>
            </div>
        </div>
    );
}
