"use client";

import React, { useMemo } from "react";
import { Bot, SendHorizontal } from "lucide-react";
import { useJourney } from "@/app/context/JourneyContext";
import { useBranding } from "@/app/context/BrandingContext";
import type { JourneyType } from "@/app/context/stepDefinitions";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import NtbConversationalTranscript, { NtbChatAvatarRow, ntbChatBubbleClass } from "@/app/components/layout/NtbConversationalTranscript";

function baseStepId(fullId: string) {
  const i = fullId.lastIndexOf(":");
  return i >= 0 ? fullId.slice(i + 1) : fullId;
}

const JOURNEY_FLOW_LABEL: Partial<Record<JourneyType, string>> = {
  ntb: "Open salary account",
  "ntb-conversion": "Salary account (conversion)",
  "etb-nk": "Salary account (ETB with KYC)",
  etb: "Salary account (ETB)",
  "personal-loan": "Personal loan",
  "auto-loan": "Auto loan",
  "education-loan": "Education loan",
  "address-verification": "Address verification",
  conversational: "Guided journey",
};

const ASSISTANT_INTRO: Record<string, string> = {
  welcome:
    "Hi! I’ll walk you through opening your salary account step by step. Start with the verification details below — I’ll stay with you until we’re done.",
  kycChoice:
    "Nice work. Next, choose how you’d like to complete identity verification. Aadhaar e-KYC is usually the quickest option.",
  ekycHandler:
    "Let’s complete e-KYC. Enter the details in the card below; we’ll validate them securely with UIDAI in this demo.",
  profileDetails:
    "We’re getting close. Share your profile information so we can match it with your employer and bank records.",
  incomeAndNominee:
    "A few declarations about income and nominee help us meet regulatory requirements and protect your account.",
  reviewApplication:
    "Please review your application carefully. When everything looks right, continue — you can still go back if you need to change anything.",
  videoKyc:
    "Almost there. Complete video KYC from the options below to unlock full digital banking features on your new account.",
  complete:
    "Congratulations — your journey steps are finished. Review the summary below for what happens next.",
  physicalKyc:
    "You’ve chosen branch / assisted KYC. Follow the instructions below; we’ll mark this step complete once you confirm.",
  autoConversion:
    "Let’s convert your existing account to a salary account. Review the details below and confirm when you’re ready.",
  etbIncomeDeclarations:
    "We need a few income declarations and consents to meet regulatory requirements before we finalize your account.",
  conversionVerification:
    "Almost done — confirm the details below match your records so we can complete verification.",
  mahindraLogin: "Sign in with your credentials to continue your loan application.",
  mahindraTncSelection: "Please review and accept the relevant terms before we customize your offer.",
  mahindraLoanCustomization: "Tell us how much you need and for how long — we’ll show a tailored plan.",
  mahindraDigitalKyc: "Complete digital KYC using the secure flow below.",
  mahindraEMandate: "Set up e-mandate so EMIs can be collected smoothly each month.",
  mahindraFinalPreview: "Review your loan summary carefully before you sign.",
  mahindraAgreement: "Read the agreement and confirm to proceed toward disbursement.",
  avConsent: "We’ll verify your address digitally. Please review consent and continue.",
  avWelcome: "Here’s what to expect for digital address verification.",
  avStatus: "Check your verification status and next actions below.",
  avType: "Tell us what kind of address we’re verifying.",
  avRequirements: "Quick checklist — make sure you’re ready before we continue.",
  avLocationAccess: "We need location access to confirm you’re at the right place.",
  avVerifyingLocation: "Hold on while we confirm your location in this demo.",
  avCaptureExterior: "Capture a clear photo of the exterior as instructed.",
  avCaptureInterior1: "Capture an interior photo from the angle shown.",
  avCaptureInterior2: "One more interior photo helps us complete the record.",
  avAdditionalPhoto: "Add an optional extra photo if the instructions ask for it.",
  avAddressProof: "Upload or confirm your address proof document.",
  avIdVerification: "Verify your ID as shown — this keeps your application compliant.",
  avFaceVerification: "A quick selfie check to match you with your ID.",
  avResidentialInfo: "Add any remaining residential details we need.",
  avComplete: "Address verification is complete — see what happens next.",
};

export default function NtbConversationalShell({
  children,
  assistantRail,
}: {
  children?: React.ReactNode;
  /** Desktop NTB split layout: assistant column only (no task / no demo chat bar). */
  assistantRail?: boolean;
}) {
  const { journeySteps, currentStepIndex, isResumeFlow, resumeTargetStepIndex, currentBranchComponent, journeyType } =
    useJourney();
  const { config } = useBranding();

  const current = journeySteps[currentStepIndex];
  const base = current ? baseStepId(current.id) : "welcome";
  const flowChip =
    (journeyType && JOURNEY_FLOW_LABEL[journeyType]) ||
    (journeyType ? "Application" : "Application");
  const introDefault =
    ASSISTANT_INTRO[base] ||
    "Continue with the step below. Your progress is saved as you go.";

  const showResumeIntro =
    !currentBranchComponent &&
    isResumeFlow &&
    currentStepIndex === 0 &&
    resumeTargetStepIndex !== null &&
    resumeTargetStepIndex > 0;

  const ntbCompletedCount = useMemo(() => {
    if (journeyType !== "ntb") return 0;
    return currentStepIndex;
  }, [journeyType, currentStepIndex]);

  const intro =
    showResumeIntro
      ? introDefault
      : journeyType === "ntb" && base === "welcome" && ntbCompletedCount === 0
        ? "When you’re ready, use the task card below to verify your mobile with OTP. Mobile and date of birth may be prefilled from your employer."
        : introDefault;

  const introDisplay = showResumeIntro
    ? "Use the task card below to verify and resume your application."
    : intro;

  const isNtbChat = journeyType === "ntb";

  if (isNtbChat && assistantRail) {
    return (
      <div
        className={cn(
          "flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200/90 shadow-md",
          "bg-gradient-to-b from-[#f0f2f6] via-[#ebeff4] to-[#e6e9ef]",
          config.preset === "neobrutalist" && "rounded-none border-2 border-black shadow-[6px_6px_0_0_#000]"
        )}
      >
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden p-2">
          <NtbConversationalTranscript compact />
          <div className="min-h-0 shrink-0">
            <NtbChatAvatarRow bubbleClassName={ntbChatBubbleClass(config.preset, "assistant")}>
              <p className="line-clamp-8 text-[11px] leading-snug text-slate-800">{introDisplay}</p>
            </NtbChatAvatarRow>
          </div>
        </div>
      </div>
    );
  }

  if (isNtbChat) {
    return (
      <div className={cn("flex flex-col w-full min-w-0 flex-1 lg:min-h-0", config.preset === "neobrutalist" && "gap-2")}>
        <div
          className={cn(
            "flex flex-col rounded-2xl border border-slate-200/90 overflow-visible shadow-md",
            "bg-gradient-to-b from-[#f0f2f6] via-[#ebeff4] to-[#e6e9ef]",
            config.preset === "neobrutalist" && "rounded-none border-2 border-black shadow-[6px_6px_0_0_#000]"
          )}
        >
          {/* Single scroll surface is AgentLayout main; avoid nested overflow-y so wheel/trackpad scroll works everywhere. */}
          <div className="px-3 sm:px-5 py-4 space-y-5 flex flex-col items-stretch w-full min-w-0">
            <NtbConversationalTranscript />

            <NtbChatAvatarRow bubbleClassName={ntbChatBubbleClass(config.preset, "assistant")}>
              <p className="text-[13px] text-slate-800 leading-relaxed whitespace-pre-wrap">{introDisplay}</p>
            </NtbChatAvatarRow>

            <div className="flex justify-start pt-1 pb-2 w-full min-w-0">
              <div className="w-full min-w-0">
                <p className="text-left text-[10px] font-semibold uppercase tracking-widest text-slate-500 mb-2">
                  Your task
                </p>
                <div
                  className={cn(
                    "rounded-2xl border border-slate-200/90 bg-white overflow-hidden ring-1 ring-slate-900/[0.04] shadow-lg",
                    config.preset === "neobrutalist" && "rounded-none border-2 border-black shadow-[4px_4px_0_0_#000]"
                  )}
                >
                  {children}
                </div>
              </div>
            </div>
          </div>

          <div
            className={cn(
              "shrink-0 border-t border-slate-200/80 bg-white/95 backdrop-blur-sm px-3 py-2.5",
              config.preset === "neobrutalist" && "border-t-2 border-black bg-white"
            )}
          >
            <div
              className={cn(
                "flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50/90 px-3 py-1.5 shadow-inner w-full max-w-full",
                config.preset === "neobrutalist" && "rounded-none border-2 border-black"
              )}
            >
              <Input
                readOnly
                placeholder="Ask me anything…"
                className="border-0 bg-transparent shadow-none focus-visible:ring-0 text-sm placeholder:text-slate-400 h-9"
                aria-label="Chat input (demo)"
              />
              <button
                type="button"
                className={cn(
                  "shrink-0 flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:text-slate-800 hover:bg-white/80 transition-colors",
                  config.preset === "neobrutalist" && "rounded-none border-2 border-black bg-slate-100"
                )}
                aria-label="Send (demo)"
              >
                <SendHorizontal className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[10px] text-slate-400 mt-1.5 text-center">
              Demo — use the task card and footer actions to continue. Chat input is visual only for now.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col w-full min-w-0 flex-1", config.preset === "neobrutalist" && "gap-3")}>
      <div className="flex justify-end mb-1">
        <span
          className={cn(
            "text-xs font-semibold text-slate-600 px-3 py-1.5 rounded-full border bg-white/90",
            config.preset === "neobrutalist"
              ? "border-2 border-black rounded-none shadow-[3px_3px_0_0_#000]"
              : "border-slate-200 shadow-sm"
          )}
        >
          {flowChip}
        </span>
      </div>

      <NtbConversationalTranscript />

      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2 sr-only">Guidance</p>

      <div className="flex gap-3 items-start mb-4">
        <div
          className={cn(
            "shrink-0 w-9 h-9 flex items-center justify-center text-white shadow-sm",
            config.preset === "neobrutalist" ? "rounded-none border-2 border-black" : "rounded-full"
          )}
          style={{ backgroundColor: config.primary }}
          aria-hidden
        >
          <Bot className="w-5 h-5" />
        </div>
        <div
          className={cn(
            "flex-1 text-sm text-slate-700 leading-relaxed",
            config.preset === "neobrutalist"
              ? "rounded-none border-2 border-black bg-white px-4 py-3 shadow-[4px_4px_0_0_#000]"
              : "rounded-2xl rounded-tl-md px-4 py-3 bg-sky-50/90 border border-sky-100/90"
          )}
          aria-live="polite"
        >
          {showResumeIntro ? "Use the options in the card below to verify and resume your application." : introDefault}
        </div>
      </div>

      <div className="w-full min-w-0">{children}</div>

      <div
        className={cn(
          "mt-8 mb-2 flex gap-2 items-center px-3 py-2 bg-white",
          config.preset === "neobrutalist"
            ? "border-2 border-black rounded-none shadow-[4px_4px_0_0_#000]"
            : "rounded-full border border-slate-200 shadow-sm"
        )}
      >
        <Input
          readOnly
          placeholder="Ask me anything…"
          className="border-0 bg-transparent shadow-none focus-visible:ring-0 text-sm placeholder:text-slate-400"
          aria-label="Assistant input (demo)"
        />
        <button
          type="button"
          className={cn(
            "shrink-0 flex h-9 w-9 items-center justify-center text-slate-500 hover:text-slate-800 transition-colors",
            config.preset === "neobrutalist" && "border-2 border-black bg-slate-100 rounded-none"
          )}
          aria-label="Send (demo)"
        >
          <SendHorizontal className="w-4 h-4" />
        </button>
      </div>
      <p className="text-[10px] text-slate-400 px-1 pb-1">
        Demo: this bar is for layout only — use the main actions on each step to continue.
      </p>
    </div>
  );
}
