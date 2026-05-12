"use client";

import React, { useMemo } from "react";
import { Bot, Check, Smartphone, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useJourney } from "@/app/context/JourneyContext";
import { useBranding } from "@/app/context/BrandingContext";
import { cn } from "@/lib/utils";

type BubbleVariant = "assistant" | "success";

export function ntbChatBubbleClass(brandingPreset: string | undefined, variant: BubbleVariant) {
  return cn(
    "flex-1 text-sm leading-relaxed px-4 py-3 shadow-sm",
    brandingPreset === "neobrutalist"
      ? "rounded-none border-2 border-black bg-white shadow-[4px_4px_0_0_#000]"
      : variant === "success"
        ? "rounded-2xl rounded-tl-md bg-emerald-50 text-slate-800 border border-emerald-100/90"
        : "rounded-2xl rounded-tl-md bg-white text-slate-800 border border-slate-200/90"
  );
}

function baseStepId(fullId: string) {
  const i = fullId.lastIndexOf(":");
  return i >= 0 ? fullId.slice(i + 1) : fullId;
}

function formatInMobile(d: string) {
  const n = d.replace(/\D/g, "");
  if (n.length === 10) return `+91 ${n.slice(0, 5)} ${n.slice(5)}`;
  return d.trim() || "your mobile number";
}

export function NtbUserBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex justify-end w-full">
      <div className="max-w-[min(85%,22rem)] rounded-2xl rounded-tr-md bg-slate-800 text-white px-4 py-2.5 text-sm shadow-sm leading-relaxed">
        {children}
      </div>
    </div>
  );
}

export function NtbStatusBanner({
  variant = "info",
  children,
  icon: Icon = AlertCircle,
}: {
  variant?: "info" | "success";
  children: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  const isSuccess = variant === "success";
  return (
    <div
      className={cn(
        "w-full max-w-full flex gap-2.5 items-start rounded-xl border px-3.5 py-2.5 text-[13px] leading-snug",
        isSuccess
          ? "border-emerald-200/90 bg-emerald-50/95 text-emerald-950"
          : "border-rose-200/90 bg-rose-50/95 text-rose-950"
      )}
    >
      <Icon className={cn("w-4 h-4 shrink-0 mt-0.5", isSuccess ? "text-emerald-600" : "text-rose-600")} aria-hidden />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function NtbChatAvatarRow({
  children,
  bubbleClassName,
}: {
  children: React.ReactNode;
  bubbleClassName: string;
}) {
  const { config } = useBranding();
  return (
    <div className="flex gap-2.5 sm:gap-3 items-end w-full max-w-full">
      <div
        className={cn(
          "shrink-0 w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center text-white shadow-sm ring-2 ring-white",
          config.preset === "neobrutalist" ? "rounded-none border-2 border-black" : "rounded-full"
        )}
        style={{ backgroundColor: config.primary }}
        aria-hidden
      >
        <Bot className="w-4 h-4 sm:w-5 sm:h-5" />
      </div>
      <div className={bubbleClassName}>{children}</div>
    </div>
  );
}

/**
 * NTB-only: chat history — user bubbles (right), status strips, assistant rows (left).
 */
export default function NtbConversationalTranscript({ compact }: { compact?: boolean }) {
  const {
    journeyType,
    journeySteps,
    currentStepIndex,
    isResumeFlow,
    resumeTargetStepIndex,
    formData,
  } = useJourney();
  const { config } = useBranding();

  const completedSteps = useMemo(() => {
    if (journeyType !== "ntb") return [];
    return journeySteps.slice(0, currentStepIndex);
  }, [journeyType, journeySteps, currentStepIndex]);

  const showResumeHint =
    isResumeFlow && currentStepIndex === 0 && resumeTargetStepIndex !== null && resumeTargetStepIndex > 0;

  const mobileFmt = useMemo(() => formatInMobile(String(formData.mobileNumber || "")), [formData.mobileNumber]);

  const otpLive = Boolean(formData.ntbOtpRequested) && !formData.ntbWelcomeVerifiedOtp && currentStepIndex === 0;

  if (journeyType !== "ntb") return null;

  if (compact) {
    return (
      <div className="min-h-0 shrink-0 space-y-1.5 overflow-hidden">
        {showResumeHint ? (
          <p className="text-[10px] font-medium leading-snug text-slate-700 line-clamp-2">Resume using the task column.</p>
        ) : null}
        {otpLive ? (
          <p className="text-[10px] font-medium leading-snug text-slate-800 line-clamp-2">
            OTP to <span className="tabular-nums">{mobileFmt}</span>…
          </p>
        ) : null}
        {completedSteps.length > 0 ? (
          <p className="text-[10px] font-semibold leading-snug text-emerald-800 line-clamp-2">
            ✓ {completedSteps.length} step{completedSteps.length !== 1 ? "s" : ""} saved
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {!showResumeHint && (
        <>
          {currentStepIndex === 0 && completedSteps.length === 0 && (
            <NtbChatAvatarRow bubbleClassName={ntbChatBubbleClass(config.preset, "assistant")}>
              <p className="font-semibold text-slate-900">Hi — I&apos;m your State Bank of India assistant.</p>
              <p className="mt-2 text-slate-600 text-[13px]">
                I&apos;ll guide you step by step. Use the <strong>task card</strong> below each update — your checklist
                stays on the right. <strong>Back</strong> in the footer undoes a step if you need to correct something.
              </p>
            </NtbChatAvatarRow>
          )}
        </>
      )}

      {showResumeHint && (
        <NtbChatAvatarRow bubbleClassName={ntbChatBubbleClass(config.preset, "assistant")}>
          <p className="text-slate-800 text-[13px]">
            Welcome back — pick up from the card below. After you verify, we&apos;ll jump to where you left off.
          </p>
        </NtbChatAvatarRow>
      )}

      {otpLive && (
        <NtbStatusBanner icon={Smartphone}>
          Verifying your mobile <strong className="tabular-nums">{mobileFmt}</strong>. Sending code…
        </NtbStatusBanner>
      )}

      <AnimatePresence initial={false}>
        {completedSteps.map((step) => {
          const base = baseStepId(step.id);
          if (base === "welcome") {
            const otpShown = String(formData.ntbWelcomeVerifiedOtp || "").trim() || "••••••";
            return (
              <motion.div
                key={step.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="space-y-3"
              >
                <NtbStatusBanner icon={Smartphone}>
                  Verifying your mobile <strong className="tabular-nums">{mobileFmt}</strong>. Sending code…
                </NtbStatusBanner>
                <NtbUserBubble>
                  <span className="font-mono tracking-[0.15em]">{otpShown}</span>
                </NtbUserBubble>
                <NtbStatusBanner variant="success" icon={Check}>
                  Mobile verified successfully! Next, let&apos;s continue with identity verification.
                </NtbStatusBanner>
              </motion.div>
            );
          }

          return (
            <motion.div
              key={step.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <NtbChatAvatarRow bubbleClassName={ntbChatBubbleClass(config.preset, "success")}>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800 flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" strokeWidth={3} aria-hidden />
                  Done
                </p>
                <p className="mt-1 text-[13px] text-slate-800">
                  <span className="font-semibold text-slate-900">{step.title}</span> — saved. Continue when
                  you&apos;re ready.
                </p>
              </NtbChatAvatarRow>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
