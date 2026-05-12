"use client";

import { useJourney } from "@/app/context/JourneyContext";
import { STEP_COMPONENTS, type JourneyType } from "@/app/context/stepDefinitions";
import JourneyContentGutter from "@/app/components/layout/JourneyContentGutter";
import NtbDesktopConversationalFeed from "@/app/components/layout/NtbDesktopConversationalFeed";
import JourneyStepWrapper from "@/app/components/JourneyStepWrapper";
import Dashboard from "@/app/components/Dashboard";
import AgentLayout from "@/app/components/layout/AgentLayout";
import { AnimatePresence } from "framer-motion";
import React, { useEffect, useRef, Suspense } from "react";

function HomeContent() {
  const {
    journeySteps,
    currentStepIndex,
    currentBranchComponent,
    showDashboard,
    isResumeFlow,
    resumeTargetStepIndex,
    startJourney,
  } = useJourney();

  const bootedRef = useRef(false);

  // Read synchronously on first render so redirect takes effect before dashboard paints.
  const [redirectToBankSite, setRedirectToBankSite] = React.useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      const raw = localStorage.getItem("pendingInvite");
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      const merged = parsed.prefilledData
        ? { ...(parsed.employee || {}), ...parsed.prefilledData }
        : parsed.prefilled || {};
      return !!merged.redirectToBankSite;
    } catch {
      return false;
    }
  });

  // If this tab was opened via Invite, read the pending invite and start the journey
  useEffect(() => {
    if (bootedRef.current) return;
    try {
      const raw = typeof window !== "undefined" ? localStorage.getItem("pendingInvite") : null;
      if (!raw) return;
      localStorage.removeItem("pendingInvite");
      bootedRef.current = true;
      const parsed = JSON.parse(raw) as {
        journeyType?: string;
        prefilledData?: Record<string, unknown>;
        employee?: Record<string, unknown>;
        prefilled?: Record<string, unknown>;
        inviteEntry?: string;
        startStepId?: string;
      };
      const { journeyType, prefilledData, employee, inviteEntry, startStepId } = parsed;
      // Merge HRMS prefilledData with employee so HRMS fields flow into the journey
      const merged = prefilledData
        ? { ...(employee || {}), ...prefilledData }
        : parsed.prefilled || {};
      // ETB-NK: existing customers with KYC are redirected to SBI's netbanking portal
      if (merged.redirectToBankSite) {
        setRedirectToBankSite(true);
        return;
      }
      const journeyUi = {
        ntbRmConversational: journeyType === "ntb" && inviteEntry === "rm-portal",
        ntbFinAgentEmployeeChat: journeyType === "ntb" && inviteEntry === "employee-finagent-chat",
      };
      if (journeyType) {
        startJourney(journeyType as JourneyType, merged as Record<string, any>, startStepId, undefined, journeyUi);
      }
    } catch { /* ignore */ }
  }, [startJourney]);

  const BranchComponent = currentBranchComponent;

  const showResumeScreen = !showDashboard && !BranchComponent && isResumeFlow &&
    currentStepIndex === 0 && resumeTargetStepIndex !== null && resumeTargetStepIndex > 0;

  const StepComponent = showResumeScreen
    ? STEP_COMPONENTS.resume
    : journeySteps[currentStepIndex]
      ? STEP_COMPONENTS[journeySteps[currentStepIndex].id]
      : null;

  // Redirect takes priority over everything — must be before showDashboard check.
  if (redirectToBankSite) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <p className="text-sm text-slate-600">Redirecting to State Bank of India&apos;s site</p>
      </div>
    );
  }

  if (showDashboard) {
    return <Dashboard />;
  }

  // Avoid blank screen: if no step to show, show dashboard link or loading
  const hasContent = BranchComponent || StepComponent;
  if (!hasContent && journeySteps.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50/50">
        <div className="text-center">
          <p className="text-slate-600 mb-4">Loading…</p>
          <a href="/" className="text-dashboard-primary font-medium hover:underline">Go to Dashboard</a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50">
      <AgentLayout>
        <JourneyContentGutter>
          <NtbDesktopConversationalFeed>
            <AnimatePresence mode="wait">
              <JourneyStepWrapper key={BranchComponent ? "branch" : showResumeScreen ? "resume" : journeySteps[currentStepIndex]?.id || "current"}>
                {BranchComponent ? (
                  <BranchComponent />
                ) : StepComponent ? (
                  React.createElement(StepComponent)
                ) : (
                  <div className="flex items-center justify-center py-12">
                    <p className="text-slate-600">Loading step…</p>
                  </div>
                )}
              </JourneyStepWrapper>
            </AnimatePresence>
          </NtbDesktopConversationalFeed>
        </JourneyContentGutter>
      </AgentLayout>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FAFBFC]">
          <div className="w-12 h-12 border-4 border-dashboard-primary border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
