"use client";

import React, { useMemo } from "react";
import { ClipboardList, Check } from "lucide-react";
import { useJourney } from "@/app/context/JourneyContext";
import { useBranding } from "@/app/context/BrandingContext";
import type { JourneyType } from "@/app/context/stepDefinitions";
import { cn } from "@/lib/utils";

const ACTIVE_SUMMARY: Partial<Record<JourneyType, string>> = {
  ntb: "Open salary account",
  "ntb-conversion": "Salary account (conversion)",
  "etb-nk": "Salary account (ETB with KYC)",
  etb: "Salary account (ETB)",
  "personal-loan": "Personal loan application",
  "auto-loan": "Auto loan application",
  "education-loan": "Education loan application",
  "address-verification": "Digital address verification",
  conversational: "Guided journey",
};

const DONE_SUMMARY: Partial<Record<JourneyType, string>> = {
  ntb: "Your salary account journey is complete.",
  "ntb-conversion": "Conversion journey is complete.",
  "etb-nk": "ETB with KYC journey is complete.",
  etb: "ETB journey is complete.",
  "personal-loan": "Loan journey is complete for this demo.",
  "auto-loan": "Loan journey is complete for this demo.",
  "education-loan": "Loan journey is complete for this demo.",
  "address-verification": "Address verification is complete.",
  conversational: "Journey complete.",
};

type RowState = "done" | "current" | "pending";

function rowState(idx: number, currentStepIndex: number, onCompleteStep: boolean): RowState {
  if (idx < currentStepIndex) return "done";
  if (idx > currentStepIndex) return "pending";
  if (onCompleteStep) return "done";
  return "current";
}

export default function NtbTaskProgressSidebar({ compact }: { compact?: boolean }) {
  const { journeySteps, currentStepIndex, journeyType } = useJourney();
  const { config } = useBranding();

  const onCompleteStep = useMemo(() => {
    const id = journeySteps[currentStepIndex]?.id || "";
    return id.endsWith(":complete") || id.endsWith(":avComplete");
  }, [journeySteps, currentStepIndex]);

  const headerStatus = onCompleteStep ? "Completed" : "In progress";
  const currentStepTitle = journeySteps[currentStepIndex]?.title?.trim();
  const headerDetail = onCompleteStep
    ? (journeyType && DONE_SUMMARY[journeyType]) || "Your journey is complete."
    : currentStepTitle || (journeyType && ACTIVE_SUMMARY[journeyType]) || "In progress";

  return (
    <aside
      className={cn(
        "w-full min-w-0 shrink-0 lg:sticky lg:self-start",
        compact ? "self-start lg:flex-[0_0_11rem] lg:w-[11rem] lg:max-w-[11rem]" : "lg:w-[200px] lg:max-w-[220px] lg:flex-[0_0_200px]",
        "lg:top-[calc(var(--journey-header-h)+env(safe-area-inset-top)+0.75rem)]"
      )}
    >
      <div className={cn("border border-slate-200/80 bg-white shadow-sm overflow-hidden", compact ? "rounded-lg" : "rounded-xl")}>
        <div
          className={cn(
            "flex items-center gap-1.5 text-white font-semibold",
            compact ? "px-2 py-1.5 text-[10px]" : "px-2.5 py-2 text-xs",
          )}
          style={{ backgroundColor: config.primary }}
        >
          <ClipboardList className={cn("shrink-0 opacity-90", compact ? "w-3 h-3" : "w-3.5 h-3.5")} aria-hidden />
          <span className="truncate">{compact ? "Steps" : "Tasks"}</span>
        </div>

        <div className={cn("border-b border-slate-100 bg-sky-50/60", compact ? "px-2 py-1.5" : "px-2.5 py-2")}>
          <p className={cn("font-semibold text-slate-600 uppercase tracking-wide", compact ? "text-[9px]" : "text-[10px]")}>
            {headerStatus}
          </p>
          <p
            className={cn(
              "font-bold text-slate-900 leading-snug break-words",
              compact ? "mt-0.5 line-clamp-2 text-[10px]" : "mt-0.5 text-xs",
            )}
          >
            {headerDetail}
          </p>
        </div>

        <ol className={cn(compact ? "space-y-0 overflow-hidden py-1 px-0.5" : "space-y-0 py-1.5 px-1")}>
          {journeySteps.map((step, idx) => {
            const state = rowState(idx, currentStepIndex, onCompleteStep);
            return (
              <li key={step.id} className={cn("flex gap-1.5 rounded-lg", compact ? "py-0.5 px-0.5" : "py-1.5 px-1")}>
                <div className="flex flex-col items-center pt-0.5 shrink-0">
                  {state === "done" && (
                    <span
                      className={cn(
                        "flex items-center justify-center rounded-full border-2 border-transparent text-white",
                        compact ? "h-4 w-4" : "h-5 w-5",
                      )}
                      style={{ backgroundColor: config.primary }}
                      aria-hidden
                    >
                      <Check className={compact ? "w-2 h-2" : "w-3 h-3"} strokeWidth={3} />
                    </span>
                  )}
                  {state === "current" && (
                    <span
                      className={cn(
                        "flex items-center justify-center rounded-full border-2 border-sky-500 bg-white ring-1 ring-sky-100",
                        compact ? "h-4 w-4" : "h-5 w-5",
                      )}
                      aria-hidden
                    >
                      <span className={compact ? "h-1 w-1 rounded-full bg-sky-500" : "w-1.5 h-1.5 rounded-full bg-sky-500"} />
                    </span>
                  )}
                  {state === "pending" && (
                    <span
                      className={cn(
                        "flex items-center justify-center rounded-full border-2 border-slate-200 bg-slate-50",
                        compact ? "h-4 w-4" : "h-5 w-5",
                      )}
                      aria-hidden
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1 pt-0.5">
                  <p
                    className={cn(
                      "font-semibold leading-tight",
                      compact ? "line-clamp-2 text-[9px]" : "line-clamp-2 text-[11px]",
                      state === "done" && "text-[color:var(--primary-bank)]",
                      state === "current" && "text-sky-700",
                      state === "pending" && "text-slate-400",
                    )}
                    title={step.title}
                  >
                    {step.title}
                  </p>
                  {!compact ? (
                    <p
                      className={cn(
                        "text-[9px] mt-0.5 font-medium",
                        state === "done" && "text-emerald-700",
                        state === "current" && "text-sky-600",
                        state === "pending" && "text-slate-400",
                      )}
                    >
                      {state === "done" ? "Done" : state === "current" ? "Now" : "—"}
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </aside>
  );
}
