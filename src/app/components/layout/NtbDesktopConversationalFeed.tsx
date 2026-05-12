"use client";

import React, { useEffect, useRef } from "react";
import { Check } from "lucide-react";
import { useJourney } from "@/app/context/JourneyContext";
import { useNtbViewportFit } from "@/app/context/NtbViewportFitContext";
import { useBranding } from "@/app/context/BrandingContext";
import { NtbChatAvatarRow, ntbChatBubbleClass } from "@/app/components/layout/NtbConversationalTranscript";
import { cn } from "@/lib/utils";
import type { Step } from "@/app/context/stepDefinitions";

function baseStepId(fullId: string) {
  const i = fullId.lastIndexOf(":");
  return i >= 0 ? fullId.slice(i + 1) : fullId;
}

function maskMobile(m: string) {
  const d = String(m || "").replace(/\D/g, "");
  if (d.length >= 10) return `+91 ${d.slice(0, 2)}******${d.slice(8)}`;
  return m?.trim() || "—";
}

function maskAadhaar(a: string) {
  const d = String(a || "").replace(/\D/g, "");
  if (d.length >= 12) return `XXXX XXXX ${d.slice(8)}`;
  return "—";
}

function handoffAfterCompletedStep(prevBase: string, fd: Record<string, unknown>): string {
  switch (prevBase) {
    case "welcome":
      return "Mobile verified successfully! Your details are saved. Next, let's continue with identity verification.";
    case "kycChoice":
      return fd.kycMethod === "physicalKyc"
        ? "Branch / assisted KYC selected. Complete verification at your branch with the checklist we emailed."
        : "KYC path confirmed. Next, let's complete Aadhaar e-KYC.";
    case "physicalKyc":
      return "Physical KYC instructions saved. Continue when you've visited the branch.";
    case "ekycHandler":
      return "Aadhaar e-KYC complete. Next, let's capture your profile and address.";
    case "profileDetails":
      return "Profile saved. A few income and nominee declarations next.";
    case "incomeAndNominee":
      return "Declarations saved. Review your application before we move to video KYC.";
    case "reviewApplication":
      return "Application reviewed. The next step is ready below.";
    case "videoKyc":
      return "Video KYC step completed. Here's your confirmation.";
    case "preApprovedOffers":
      return "Offers reviewed. Let's continue with video KYC.";
    default:
      return "Step completed — continue below.";
  }
}

function ArchiveFieldRow({
  label,
  value,
  primary,
  neobrutalist,
}: {
  label: string;
  value: React.ReactNode;
  primary: string;
  neobrutalist: boolean;
}) {
  return (
    <div className="flex gap-2.5 text-[13px] leading-snug">
      <Check
        className={cn("mt-0.5 h-4 w-4 shrink-0", neobrutalist && "stroke-[3]")}
        style={{ color: primary }}
        aria-hidden
      />
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{label}</div>
        <div className="mt-0.5 font-medium text-slate-900 break-words">{value}</div>
      </div>
    </div>
  );
}

function ArchivedStepCard({
  step,
  formData,
  primary,
  preset,
}: {
  step: Step;
  formData: Record<string, unknown>;
  primary: string;
  preset: string | undefined;
}) {
  const base = baseStepId(step.id);
  const neo = preset === "neobrutalist";
  const rows: { label: string; value: React.ReactNode }[] = [];

  switch (base) {
    case "welcome": {
      if (formData.name) rows.push({ label: "Name", value: String(formData.name) });
      rows.push({ label: "Mobile number", value: maskMobile(String(formData.mobileNumber || "")) });
      if (formData.dob) rows.push({ label: "Date of birth", value: String(formData.dob) });
      if (formData.pan) rows.push({ label: "PAN number", value: String(formData.pan) });
      if (formData.email) rows.push({ label: "Email", value: String(formData.email) });
      const aad = String(formData.aadhaarNumber || "").replace(/\D/g, "");
      if (aad.length === 12) rows.push({ label: "Aadhaar number", value: maskAadhaar(aad) });
      const otp = String(formData.ntbWelcomeVerifiedOtp || "").trim();
      rows.push({ label: "OTP", value: otp ? "•••••• verified" : "Verified" });
      break;
    }
    case "kycChoice": {
      const m = formData.kycMethod === "physicalKyc" ? "Branch / assisted KYC" : "Aadhaar e-KYC";
      rows.push({ label: "Selected method", value: m });
      break;
    }
    case "physicalKyc": {
      rows.push({
        label: "Status",
        value: "Physical KYC chosen — complete at branch with valid ID and address proof.",
      });
      break;
    }
    case "ekycHandler": {
      rows.push({ label: "Aadhaar number", value: maskAadhaar(String(formData.aadhaarNumber || "")) });
      rows.push({
        label: "UIDAI consent",
        value: formData.ekycUidaiConsent ? "Provided" : "—",
      });
      rows.push({ label: "e-KYC", value: "Completed in this session" });
      break;
    }
    case "profileDetails": {
      if (formData.fatherName) rows.push({ label: "Father's name", value: String(formData.fatherName) });
      if (formData.motherName) rows.push({ label: "Mother's name", value: String(formData.motherName) });
      const city = [formData.permanentAddressCity, formData.permanentAddressState].filter(Boolean).join(", ");
      const pin = formData.permanentAddressPincode ? String(formData.permanentAddressPincode) : "";
      if (city || pin) rows.push({ label: "Permanent address", value: [city, pin].filter(Boolean).join(" ") || "—" });
      if (formData.email) rows.push({ label: "Email", value: String(formData.email) });
      if (rows.length === 0) rows.push({ label: "Profile", value: "Details saved" });
      break;
    }
    case "incomeAndNominee": {
      if (formData.incomeRange) rows.push({ label: "Income band", value: String(formData.incomeRange) });
      const inc = formData.grossAnnualIncome || formData.income;
      if (inc) rows.push({ label: "Annual income", value: String(inc) });
      const wn = formData.wantsNominee;
      if (typeof wn === "boolean") {
        rows.push({
          label: "Nominee",
          value: wn ? "Details captured" : "Not added",
        });
      }
      if (rows.length === 0) rows.push({ label: "Declarations", value: "Saved" });
      break;
    }
    case "reviewApplication": {
      rows.push({ label: "Application", value: "Reviewed and confirmed" });
      break;
    }
    case "videoKyc": {
      rows.push({
        label: "Video KYC",
        value: formData.vkycConsent ? "Consent recorded — slot / demo step completed" : "Step completed",
      });
      break;
    }
    case "complete": {
      rows.push({
        label: "Account",
        value: formData.accountNumber ? String(formData.accountNumber) : "Application submitted",
      });
      break;
    }
    case "preApprovedOffers": {
      rows.push({ label: "Pre-approved offers", value: "Reviewed in this session" });
      break;
    }
    default:
      rows.push({ label: "Step", value: "Completed" });
  }

  return (
    <div
      className={cn(
        "w-full rounded-2xl border border-slate-200/90 bg-white p-4 shadow-lg ring-1 ring-slate-900/[0.04]",
        neo && "rounded-none border-2 border-black shadow-[4px_4px_0_0_#000]"
      )}
    >
      <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
        <h3 className="text-sm font-semibold leading-snug text-slate-900">{step.title}</h3>
        <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800">
          Done
        </span>
      </div>
      <div className="mt-3 space-y-3">
        {rows.map((r) => (
          <ArchiveFieldRow key={r.label} label={r.label} value={r.value} primary={primary} neobrutalist={neo} />
        ))}
      </div>
    </div>
  );
}

/**
 * Desktop NTB “FinAgent” column: scroll inside this region only; stack assistant handoffs + read-only
 * cards for every completed step, then the live current step (children).
 */
export default function NtbDesktopConversationalFeed({ children }: { children: React.ReactNode }) {
  const viewportFit = useNtbViewportFit();
  const { journeyType, journeySteps, currentStepIndex, formData, currentBranchComponent } = useJourney();
  const { config } = useBranding();
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const completed = React.useMemo(() => {
    if (journeyType !== "ntb" || currentStepIndex <= 0) return [];
    return journeySteps.slice(0, currentStepIndex);
  }, [journeyType, journeySteps, currentStepIndex]);

  useEffect(() => {
    if (!viewportFit || journeyType !== "ntb") return;
    const id = window.requestAnimationFrame(() => {
      bottomRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
    });
    return () => window.cancelAnimationFrame(id);
  }, [viewportFit, journeyType, currentStepIndex, journeySteps.length]);

  if (currentBranchComponent || journeyType !== "ntb" || !viewportFit) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overflow-x-hidden overscroll-y-contain px-0.5 pb-3 pt-0.5 sm:px-1">
        {completed.map((step) => (
          <React.Fragment key={step.id}>
            <ArchivedStepCard
              step={step}
              formData={formData as Record<string, unknown>}
              primary={config.primary}
              preset={config.preset}
            />
            <NtbChatAvatarRow bubbleClassName={ntbChatBubbleClass(config.preset, "assistant")}>
              <p className="text-[13px] leading-relaxed text-slate-800">
                {handoffAfterCompletedStep(baseStepId(step.id), formData as Record<string, unknown>)}
              </p>
            </NtbChatAvatarRow>
          </React.Fragment>
        ))}

        <div ref={bottomRef} className="w-full shrink-0">
          <div className="w-full min-w-0">{children}</div>
        </div>
      </div>
    </div>
  );
}
