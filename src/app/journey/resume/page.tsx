"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import AgentLayout from "@/app/components/layout/AgentLayout";
import JourneyContentGutter from "@/app/components/layout/JourneyContentGutter";
import NtbDesktopConversationalFeed from "@/app/components/layout/NtbDesktopConversationalFeed";
import JourneyStepWrapper from "@/app/components/JourneyStepWrapper";
import { STEP_COMPONENTS } from "@/app/context/stepDefinitions";
import { useJourney } from "@/app/context/JourneyContext";
import StepError from "@/app/components/steps/StepError";
import { AnimatePresence } from "framer-motion";
import type { JourneyType } from "@/app/context/stepDefinitions";
import { readLoanResumeBundle } from "@/lib/employeeJourneyHub";

const PENDING_INVITE_KEY = "pendingInvite";

export default function JourneyResumePage() {
  const router = useRouter();
  const { journeySteps, currentStepIndex, currentBranchComponent, startJourney } = useJourney();
  const [loadError, setLoadError] = useState<{ title: string; message: string } | null>(null);
  const [started, setStarted] = useState(false);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    try {
      const raw = typeof window !== "undefined" ? localStorage.getItem(PENDING_INVITE_KEY) : null;
      if (!raw) {
        setLoadError({
          title: "No resume data",
          message: "Please use the RM dashboard Retrigger button to send the employee back to their journey.",
        });
        return;
      }

      const invite = JSON.parse(raw) as {
        journeyType: JourneyType;
        employee?: { id: string; name: string; email: string; phone?: string };
        prefilledData?: Record<string, unknown>;
        startStepId?: string;
        resumeFromSavedBundle?: boolean;
        inviteEntry?: string;
      };

      startedRef.current = true;
      const prefilled = invite.employee
        ? {
            employeeId: invite.employee.id,
            name: invite.employee.name,
            email: invite.employee.email,
            mobileNumber: invite.employee.phone,
            phone: invite.employee.phone,
            ...(invite.prefilledData || {}),
          }
        : { ...(invite.prefilledData || {}) };

      const empId = typeof prefilled.employeeId === "string" ? prefilled.employeeId : undefined;
      const loanKinds: JourneyType[] = ["personal-loan", "auto-loan", "education-loan"];
      let loanBundle = null;
      if (
        invite.resumeFromSavedBundle &&
        empId &&
        loanKinds.includes(invite.journeyType)
      ) {
        loanBundle = readLoanResumeBundle(
          empId,
          invite.journeyType as "personal-loan" | "auto-loan" | "education-loan"
        );
      }

      const journeyUi = {
        ntbRmConversational: invite.journeyType === "ntb" && invite.inviteEntry === "rm-portal",
        ntbFinAgentEmployeeChat: invite.journeyType === "ntb" && invite.inviteEntry === "employee-finagent-chat",
      };
      startJourney(invite.journeyType, prefilled, invite.startStepId, loanBundle, journeyUi);
      setStarted(true);
    } catch {
      setLoadError({
        title: "Something went wrong",
        message: "Unable to resume the journey. Please try again from the RM dashboard.",
      });
    }
  }, [startJourney]);

  const BranchComponent = currentBranchComponent;

  if (loadError) {
    return (
      <div className="min-h-screen bg-slate-50/50">
        <AgentLayout>
          <JourneyContentGutter>
            <StepError
              title={loadError.title}
              message={loadError.message}
              onBackToHome={() => router.push("/")}
            />
          </JourneyContentGutter>
        </AgentLayout>
      </div>
    );
  }

  if (!started) {
    return (
      <div className="min-h-screen bg-slate-50/50">
        <AgentLayout>
          <JourneyContentGutter>
            <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/40 p-10 text-center">
              <p className="text-slate-600 font-semibold">Resuming your journey…</p>
            </div>
          </JourneyContentGutter>
        </AgentLayout>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50">
      <AgentLayout>
        <JourneyContentGutter>
          <NtbDesktopConversationalFeed>
            <AnimatePresence mode="wait">
              <JourneyStepWrapper
                key={BranchComponent ? "branch" : journeySteps[currentStepIndex]?.id || "current"}
              >
                {BranchComponent ? (
                  <BranchComponent />
                ) : journeySteps[currentStepIndex] ? (
                  React.createElement(STEP_COMPONENTS[journeySteps[currentStepIndex].id])
                ) : null}
              </JourneyStepWrapper>
            </AnimatePresence>
          </NtbDesktopConversationalFeed>
        </JourneyContentGutter>
      </AgentLayout>
    </div>
  );
}
