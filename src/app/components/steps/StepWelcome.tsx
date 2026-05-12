"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useJourney } from "@/app/context/JourneyContext";
import { useBranding } from "@/app/context/BrandingContext";
import { useJourneyConfig } from "@/app/context/JourneyConfigContext";
import type { FieldConfig, FieldKind } from "@/app/context/JourneyConfigContext";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, AlertCircle, ArrowRight, ShieldCheck, Bookmark, Smartphone, Check } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import StepCard from "@/app/components/layout/StepCard";
import { useNtbViewportFit } from "@/app/context/NtbViewportFitContext";
import { Checkbox } from "@/components/ui/checkbox";
import { WelcomeFieldRenderer } from "@/app/components/shared/StepFieldRenderer";

export default function StepWelcome() {
  const {
    updateFormData,
    formData,
    prefilledData,
    addNotification,
    nextStep,
    setBottomBarContent,
    journeySteps,
    currentStepIndex,
    journeyType,
    ntbRmConversationalUi,
  } = useJourney();
  const { config } = useBranding();
  const { config: journeyConfig } = useJourneyConfig();
  const viewportFit = useNtbViewportFit();

  const [name, setName] = useState(formData.name || "");
  const [mobileNumber, setMobileNumber] = useState(formData.mobileNumber || "");
  const [dob, setDob] = useState(formData.dob || "");
  const [email, setEmail] = useState(formData.email || "");
  const [pan, setPan] = useState(formData.pan || "");
  const [aadhaarNumber, setAadhaarNumber] = useState(formData.aadhaarNumber || "");
  const [consent, setConsent] = useState(false);
  const [companyPortalConsent, setCompanyPortalConsent] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const DEMO_OTP = "123456";

  // Welcome step field layout (matches HDFC source of truth):
  // NTB, NTB-conversion, ETB-NK, ETB: show mobileNumber, dob, pan
  //   - NTB: mobile+dob disabled (prefilled); pan editable (demo note shown)
  //   - ETB / ETB-NK: mobile+dob+pan all disabled (prefilled from invite)
  // All other journey types: show name + mobileNumber
  const showTriFields = journeyType === "ntb" || journeyType === "ntb-conversion" || journeyType === "etb-nk" || journeyType === "etb";

  // Returns true when a field should be read-only/disabled because it is prefilled from the invite.
  // Matches HDFC StepWelcome disabled rules exactly:
  //   mobile & dob  → disabled for all salary account journeys
  //   pan           → disabled for etb and etb-nk; editable for ntb/ntb-conversion (demo note)
  const isPrefilledField = (fieldId: string): boolean => {
    if (fieldId === "mobileNumber" || fieldId === "dob") {
      return journeyType === "ntb" || journeyType === "ntb-conversion" || journeyType === "etb-nk" || journeyType === "etb";
    }
    if (fieldId === "pan") {
      return journeyType === "etb" || journeyType === "etb-nk";
    }
    return false;
  };

  const welcomeFields = useMemo(() => {
    if (showTriFields) {
      return [
        { id: "mobileNumber", label: "Mobile Number", source: "bank-api" as const },
        { id: "dob", label: "Date of Birth", source: "bank-api" as const },
        { id: "pan", label: "PAN Number", source: "bank-api" as const },
      ] as FieldConfig[];
    }
    const defaultOrder: FieldConfig[] = [
      { id: "name", label: "Full Name", source: "bank-api" },
      { id: "mobileNumber", label: "Mobile Number", source: "bank-api" },
    ];
    const layout = journeyConfig.stepFieldLayouts?.welcome;
    if (!layout?.length) return defaultOrder;
    const filtered = layout.filter((f) => f.id === "name" || f.id === "mobileNumber");
    return filtered.length > 0 ? filtered : defaultOrder;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [journeyConfig.stepFieldLayouts?.welcome, showTriFields]);

  const dataFieldsOnly = useMemo(
    () => welcomeFields.filter((f) => f.id !== "otp"),
    [welcomeFields]
  );
  const lastBottomBarKeyRef = useRef<string | null>(null);
  const otpSectionRef = useRef<HTMLDivElement | null>(null);
  const otpInputRef = useRef<HTMLInputElement | null>(null);
  const isEtbAutoConversion = journeyType === "etb";

  /** Conversational NTB welcome (RM invite or global conversational layout). */
  const isNtbConversationalWelcome =
    journeyType === "ntb" &&
    showTriFields &&
    (ntbRmConversationalUi || journeyConfig.conversationalJourneyLayout !== false);

  const stepLabel = React.useMemo(() => {
    const total = journeySteps.length || 0;
    if (!total) return undefined;
    return `Step ${currentStepIndex + 1} of ${total}`;
  }, [journeySteps.length, currentStepIndex]);

  useEffect(() => {
    trackEvent('page_viewed', { page: 'welcome' });
  }, []);

  // Sync prefilled formData into local state when it changes (e.g. from invite/demo)
  // Welcome page: only name and mobileNumber are prefilled; aadhaar never prefilled
  useEffect(() => {
    if (otpSent) return;
    if (formData.name != null) setName(String(formData.name));
    if (formData.mobileNumber != null) setMobileNumber(String(formData.mobileNumber));
    if (formData.dob != null) setDob(String(formData.dob));
    if (formData.email != null) setEmail(String(formData.email));
    if (formData.pan != null) setPan(String(formData.pan));
    if (formData.aadhaarNumber != null) setAadhaarNumber(String(formData.aadhaarNumber));
    if (formData.ekycUidaiConsent === true) setConsent(true);
  }, [formData.name, formData.mobileNumber, formData.dob, formData.email, formData.pan, formData.aadhaarNumber, formData.ekycUidaiConsent, otpSent]);

  // When company portal consent is given, prefill the rest of the journey (excluding aadhaar)
  useEffect(() => {
    if (!companyPortalConsent || !journeyConfig.prefillOnConsent) return;
    const rest = { ...prefilledData };
    delete rest.aadhaarNumber;
    delete rest.name;
    delete rest.mobileNumber;
    if (Object.keys(rest).length > 0) {
      updateFormData(rest);
    }
  }, [companyPortalConsent, journeyConfig.prefillOnConsent, prefilledData, updateFormData]);

  const validateForm = useCallback(() => {
    const errors: Record<string, string> = {};
    const hasField = (id: FieldKind) => dataFieldsOnly.some((f) => f.id === id);

    if (hasField("name") && !name?.trim()) {
      errors.name = journeyConfig.errorMessages.requiredField || "Please enter your full name";
    }
    const mobileRegex = /^[6-9]\d{9}$/;
    if (hasField("mobileNumber") && (!mobileNumber || !mobileRegex.test(mobileNumber))) {
      errors.mobileNumber = journeyConfig.errorMessages.requiredField || "Please enter a valid 10-digit mobile number";
    }
    if (hasField("dob") && !dob) {
      errors.dob = journeyConfig.errorMessages.requiredField || "Please provide your date of birth";
    }
    if (hasField("email")) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email) errors.email = journeyConfig.errorMessages.requiredField || "Please enter your email";
      else if (!emailRegex.test(email)) errors.email = "Please enter a valid email address";
    }
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    if (hasField("pan")) {
      if (!pan) errors.pan = journeyConfig.errorMessages.requiredField || "Please enter your PAN number";
      else if (!panRegex.test(pan)) errors.pan = "Please enter a valid Indian PAN (e.g. ABCDE1234F)";
    }
    if (hasField("aadhaarNumber")) {
      const aadhaarRaw = (aadhaarNumber || "").replace(/\D/g, "");
      if (aadhaarRaw.length !== 12) {
        errors.aadhaarNumber = journeyConfig.errorMessages.requiredField || "Please enter a valid 12-digit Aadhaar number";
      }
    }
    if (!consent) {
      errors.consent = journeyConfig.errorMessages.consentRequired || "Please accept the terms to continue";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  }, [consent, name, dob, email, mobileNumber, pan, aadhaarNumber, dataFieldsOnly, journeyConfig.errorMessages]);

  const requestOtp = useCallback(async () => {
    if (!validateForm()) return;

    setIsLoading(true);
    updateFormData({
      name: name?.trim(),
      mobileNumber,
      dob,
      pan,
      companyPortalConsent,
      ntbOtpRequested: true,
      ...(dataFieldsOnly.some((f) => f.id === "email") ? { email } : {}),
      ...(dataFieldsOnly.some((f) => f.id === "aadhaarNumber") ? { aadhaarNumber: (aadhaarNumber || "").replace(/\D/g, "") } : {}),
    });

    setTimeout(() => {
      setIsLoading(false);
      setOtpSent(true);
      addNotification(`${config.name}`, `Your OTP is: ${DEMO_OTP}`);
    }, 800);
  }, [addNotification, config.name, name, dob, email, mobileNumber, pan, aadhaarNumber, companyPortalConsent, dataFieldsOnly, updateFormData, validateForm, DEMO_OTP]);

  useEffect(() => {
    if (!isEtbAutoConversion || otpSent) return;
    updateFormData({
      name: name?.trim(),
      mobileNumber,
      dob,
      pan,
      companyPortalConsent,
      ...(dataFieldsOnly.some((f) => f.id === "email") ? { email } : {}),
      ...(dataFieldsOnly.some((f) => f.id === "aadhaarNumber") ? { aadhaarNumber: (aadhaarNumber || "").replace(/\D/g, "") } : {}),
    });
    setOtpSent(true);
    addNotification(`${config.name}`, `Your OTP is: ${DEMO_OTP}`);
  }, [addNotification, config.name, name, dob, email, mobileNumber, otpSent, pan, aadhaarNumber, companyPortalConsent, dataFieldsOnly, updateFormData, DEMO_OTP]);

  const verifyOtp = useCallback(() => {
    if (otp.length !== 6) return;
    // Demo mode: fixed OTP 123456 succeeds; any 6 digits in dev
    const isValid = otp === DEMO_OTP || process.env.NODE_ENV === "development";
    if (!isValid) {
      setValidationErrors((p) => ({ ...p, otp: journeyConfig.errorMessages.otpValidationFailed || "Invalid OTP" }));
      return;
    }
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      updateFormData({ ntbWelcomeVerifiedOtp: otp });
      nextStep();
    }, 800);
  }, [nextStep, otp, journeyConfig.errorMessages.otpValidationFailed, updateFormData]);

  useEffect(() => {
    if (!otpSent) return;

    // Mobile-first: ensure OTP section is visible and focused.
    // Use rAF so layout has committed before scrolling.
    const id = requestAnimationFrame(() => {
      otpSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      otpInputRef.current?.focus?.();
    });
    return () => cancelAnimationFrame(id);
  }, [otpSent]);

  useEffect(() => {
    if (isNtbConversationalWelcome) {
      setBottomBarContent(null);
      lastBottomBarKeyRef.current = null;
      return;
    }

    const primaryLabel = journeyConfig.ctaLabels.continue ?? "Continue";
    const disabled = isLoading || (otpSent ? otp.length !== 6 : false);
    const onClick = otpSent ? verifyOtp : requestOtp;
    const resolvedLabel = isEtbAutoConversion ? (journeyConfig.ctaLabels.verifyOtp ?? journeyConfig.ctaLabels.continue ?? "Continue") : primaryLabel;
    const resolvedDisabled = isEtbAutoConversion ? isLoading || otp.length !== 6 || !consent : disabled;
    const resolvedClick = isEtbAutoConversion ? verifyOtp : onClick;
    const bottomBarKey = `${otpSent}|${isLoading}|${otp.length}|${name}|${mobileNumber}|${dob}|${pan}|${email}|${aadhaarNumber}|${consent}|${companyPortalConsent}`;

    // Prevent any accidental render -> effect -> state -> render loops by ensuring
    // we only update the bottom bar when its inputs meaningfully change.
    if (lastBottomBarKeyRef.current === bottomBarKey) return;
    lastBottomBarKeyRef.current = bottomBarKey;

    setBottomBarContent(
      <div className="w-full flex justify-end">
        <Button
          type="button"
          onClick={resolvedClick}
          disabled={resolvedDisabled}
          variant="primary-cta"
          className="btn-primary w-full md:w-[360px]"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              {otpSent ? "Verifying..." : "Sending OTP..."}
            </>
          ) : (
            <>
              {resolvedLabel}
              <ArrowRight className="w-5 h-5" />
            </>
          )}
        </Button>
      </div>
    );
  }, [
    dob,
    isEtbAutoConversion,
    isLoading,
    name,
    mobileNumber,
    otp.length,
    otpSent,
    pan,
    email,
    aadhaarNumber,
    consent,
    companyPortalConsent,
    requestOtp,
    setBottomBarContent,
    verifyOtp,
    journeyConfig.ctaLabels.verifyOtp,
    isNtbConversationalWelcome,
  ]);

  const heroTitle = journeyConfig.stepTitles.heroTitle;
  const heroSubtitle = journeyConfig.stepTitles.heroSubtitle;

  const mobileDisplay = useMemo(() => {
    const d = (mobileNumber || "").replace(/\D/g, "");
    if (d.length === 10) return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
    return mobileNumber || "—";
  }, [mobileNumber]);

  const mobileLast4 = useMemo(() => {
    const d = (mobileNumber || "").replace(/\D/g, "");
    return d.length >= 4 ? d.slice(-4) : "••••";
  }, [mobileNumber]);

  if (isNtbConversationalWelcome) {
    return (
      <StepCard maxWidth="6xl">
        <div className={cn("w-full min-h-0", viewportFit ? "space-y-3" : "space-y-8")}>
          <div className={cn("flex w-full min-w-0 flex-col gap-3", viewportFit && "gap-2")}>
            <p
              className={cn(
                "rounded-2xl rounded-tl-md border border-sky-100/90 bg-sky-50/90 leading-relaxed text-slate-700",
                viewportFit ? "px-3 py-2 text-xs" : "px-4 py-3 text-sm",
              )}
            >
              {ntbRmConversationalUi
                ? "First, confirm the details your RM shared with us. If anything looks wrong, ask your RM to update HR records before you continue."
                : "First, confirm your contact details match what we have from your employer. If anything looks wrong, ask your HR team to update records before you continue."}
            </p>

            <div
              className={cn(
                "w-full min-w-0 rounded-2xl border border-slate-200/90 bg-white shadow-sm",
                viewportFit ? "p-3 md:p-4" : "p-5 md:p-6",
              )}
            >
              <h2 className={cn("font-bold text-slate-900", viewportFit ? "mb-0.5 text-sm" : "mb-1 text-base")}>
                Confirm your identity
              </h2>
              <p className={cn("text-slate-600", viewportFit ? "mb-3 text-xs" : "mb-5 text-sm")}>
                These fields are prefilled from your invite.
              </p>
              <dl className={cn(viewportFit ? "mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-x-4 sm:gap-y-1" : "mb-6 space-y-4")}>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 border-b border-slate-100 pb-3">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Mobile</dt>
                  <dd className="text-sm font-semibold text-slate-900 tabular-nums">{mobileDisplay}</dd>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 border-b border-slate-100 pb-3">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Date of birth</dt>
                  <dd className="text-sm font-semibold text-slate-900">{dob || "—"}</dd>
                </div>
                {(name?.trim() || formData.name) && (
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 border-b border-slate-100 pb-3">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Name on account</dt>
                    <dd className="text-sm font-semibold text-slate-900 text-right sm:text-left break-words">
                      {(name || formData.name || "").toString().trim() || "—"}
                    </dd>
                  </div>
                )}
                {otpSent ? (
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500 pt-0.5">PAN number</dt>
                    <dd className="flex items-center gap-2 text-sm font-semibold text-slate-900 font-mono tracking-wide">
                      <span>{(pan || "").toUpperCase() || "—"}</span>
                      {pan && /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i.test(pan) ? (
                        <Check className="w-4 h-4 shrink-0 text-[var(--primary-bank)]" aria-label="Verified format" />
                      ) : null}
                    </dd>
                  </div>
                ) : null}
              </dl>

              {!otpSent ? (
                <div className={cn(viewportFit ? "mb-3" : "mb-6")}>
                  <WelcomeFieldRenderer
                    field={{ id: "pan", label: "PAN Number", source: "bank-api" }}
                    value={pan}
                    onChange={(v) => {
                      setPan(v);
                      if (validationErrors.pan) setValidationErrors((p) => { const n = { ...p }; delete n.pan; return n; });
                    }}
                    error={validationErrors.pan}
                    disabled={false}
                    isPrefilled={isPrefilledField("pan")}
                  />
                </div>
              ) : null}

              <div className={cn("border-t border-slate-100 pt-2", viewportFit ? "space-y-2" : "space-y-4")}>
                <div className={cn("flex items-center gap-2", viewportFit ? "mb-0.5" : "mb-1")}>
                  <ShieldCheck className={cn("text-slate-400", viewportFit ? "h-3.5 w-3.5" : "h-4 w-4")} />
                  <span className={cn("font-semibold text-slate-700", viewportFit ? "text-xs" : "text-sm")}>Consent</span>
                </div>
                <label className="flex cursor-pointer items-start gap-2 group sm:gap-3">
                  <Checkbox
                    checked={consent}
                    onCheckedChange={(v) => {
                      const next = v === true;
                      setConsent(next);
                      if (validationErrors.consent) {
                        setValidationErrors((prev) => { const n = { ...prev }; delete n.consent; return n; });
                      }
                    }}
                    className="mt-0.5 rounded-[var(--radius)] border-gray-300 data-[state=checked]:bg-[var(--primary-bank)] data-[state=checked]:border-[var(--primary-bank)]"
                  />
                  <span className={cn("leading-snug text-gray-600", viewportFit ? "text-[11px] leading-snug" : "text-sm leading-relaxed")}>
                    {`I authorize ${config.name} to access my credit information and KYC details for account opening purposes.`}
                  </span>
                </label>
                {journeyConfig.prefillOnConsent && Object.keys(prefilledData).some((k) => !["name", "mobileNumber"].includes(k)) && (
                  <label className="flex cursor-pointer items-start gap-2 group sm:gap-3">
                    <Checkbox
                      checked={companyPortalConsent}
                      onCheckedChange={(v) => {
                        setCompanyPortalConsent(v === true);
                      }}
                      className="mt-0.5 rounded-[var(--radius)] border-gray-300 data-[state=checked]:bg-[var(--primary-bank)] data-[state=checked]:border-[var(--primary-bank)]"
                    />
                    <span className={cn("leading-snug text-gray-600", viewportFit ? "text-[11px] leading-snug" : "text-sm leading-relaxed")}>
                      {journeyConfig.legalTexts.companyPortalConsent ||
                        "I consent to fetch my data from my company portal to prefill this application. If I do not consent, I will enter all details manually."}
                    </span>
                  </label>
                )}
                {validationErrors.consent && (
                  <p className="error-text text-xs flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {validationErrors.consent}
                  </p>
                )}
              </div>

              {!otpSent && (
                <Button
                  type="button"
                  variant="primary-cta"
                  className={cn("btn-primary w-full", viewportFit ? "mt-3 h-9 text-sm" : "mt-6 h-11")}
                  disabled={isLoading}
                  onClick={() => void requestOtp()}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Sending code…
                    </>
                  ) : (
                    <>
                      Send code to mobile
                      <ArrowRight className="w-5 h-5" />
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>

          {otpSent && (
            <>
              <div className="flex justify-end">
                <div className="rounded-2xl rounded-tr-md bg-slate-800 text-white px-4 py-2.5 text-sm max-w-[85%] shadow-sm">
                  Details look correct — send the code.
                </div>
              </div>

              <div className="flex flex-col gap-3 w-full min-w-0">
                <div
                  ref={otpSectionRef}
                  className="rounded-2xl border border-slate-200/90 bg-white shadow-sm p-5 md:p-6 animate-in fade-in duration-300"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Smartphone className="w-4 h-4 text-[var(--primary-bank)]" aria-hidden />
                    <h3 className="text-base font-bold text-slate-900">OTP sent to your mobile</h3>
                  </div>
                  <p className="text-sm text-slate-600 mb-4">
                    Enter the code sent to the number ending with {mobileLast4}.
                  </p>
                  <label htmlFor="otp-conv" className="form-label text-xs font-semibold text-slate-600">
                    6-digit OTP
                  </label>
                  <Input
                    id="otp-conv"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    ref={otpInputRef}
                    className="enterprise-input text-center tracking-[0.25em] font-mono mt-1"
                    placeholder="• • • • • •"
                    autoFocus
                    disabled={isLoading}
                  />
                  {validationErrors.otp && (
                    <p className="error-text mt-2 text-xs flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {validationErrors.otp}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-slate-500">
                    <button type="button" className="btn-link text-xs" onClick={() => { setOtpSent(false); setOtp(""); }}>
                      Edit details
                    </button>
                    <span className="text-slate-300">|</span>
                    <button type="button" className="btn-link text-xs" onClick={() => void requestOtp()}>
                      Resend code
                    </button>
                  </div>
                  <Button
                    type="button"
                    variant="primary-cta"
                    className="btn-primary w-full mt-5 h-11"
                    disabled={isLoading || otp.length !== 6}
                    onClick={() => void verifyOtp()}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Verifying…
                      </>
                    ) : (
                      <>
                        Verify OTP
                        <ArrowRight className="w-5 h-5" />
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-2 text-sm text-slate-500">
            <Bookmark className="w-3.5 h-3.5 text-slate-400" />
            <span>Progress saves automatically.</span>
            <button
              type="button"
              onClick={() => {
                updateFormData({ name, mobileNumber, dob, pan, email, aadhaarNumber, companyPortalConsent });
                addNotification(config.name, "Progress saved. Use the same link or add ?resume=true to continue.");
              }}
              className="font-medium text-[var(--primary-bank)] hover:underline"
            >
              Save &amp; continue later →
            </button>
          </div>
        </div>
      </StepCard>
    );
  }

  return (
    <StepCard step={stepLabel} maxWidth="6xl">
      {heroTitle && (
        <div className="rounded-2xl p-6 mb-6 text-center border border-slate-100 bg-slate-50/50">
          <h2 className="text-xl md:text-2xl font-bold" style={{ color: "var(--primary-bank)" }}>{heroTitle}</h2>
          {heroSubtitle && <p className="text-sm text-slate-600 mt-1">{heroSubtitle}</p>}
        </div>
      )}
      {/* Header */}
      <div className="page-header mb-6">
        <h1 className="page-title text-2xl md:text-3xl">{journeyConfig.stepTitles.welcome}</h1>
        <p className="page-subtitle text-slate-600 mt-1">
          Please provide your details to begin your account setup
        </p>
      </div>

      {/* Save & Continue Later - compact */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span className="text-sm text-slate-500 flex items-center gap-1.5">
          <Bookmark className="w-3.5 h-3.5 text-slate-400" />
          Progress saved automatically
        </span>
        <button
          type="button"
          onClick={() => {
            updateFormData({ name, mobileNumber, dob, pan, email, aadhaarNumber, companyPortalConsent });
            addNotification(config.name, "Progress saved. Use the same link or add ?resume=true to continue.");
          }}
          className="text-sm font-medium text-[var(--primary-bank)] hover:underline"
        >
          Save & continue later →
        </button>
      </div>

      {/* Form - 2-column layout */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!otpSent) requestOtp();
        }}
        className="space-y-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">
          {/* Dynamic fields from stepFieldLayouts - distributed in 2 cols */}
          {dataFieldsOnly.map((field) => {
          const valueMap: Record<string, string> = {
            name,
            mobileNumber,
            dob,
            email,
            pan,
            aadhaarNumber,
          };
          const setterMap: Record<string, (v: string) => void> = {
            name: (v) => {
              setName(v);
              if (validationErrors.name) setValidationErrors((p) => { const n = { ...p }; delete n.name; return n; });
            },
            mobileNumber: (v) => {
              setMobileNumber(v);
              if (validationErrors.mobileNumber) setValidationErrors((p) => { const n = { ...p }; delete n.mobileNumber; return n; });
            },
            dob: (v) => {
              setDob(v);
              if (validationErrors.dob) setValidationErrors((p) => { const n = { ...p }; delete n.dob; return n; });
            },
            email: (v) => {
              setEmail(v);
              if (validationErrors.email) setValidationErrors((p) => { const n = { ...p }; delete n.email; return n; });
            },
            pan: (v) => {
              setPan(v);
              if (validationErrors.pan) setValidationErrors((p) => { const n = { ...p }; delete n.pan; return n; });
            },
            aadhaarNumber: (v) => {
              setAadhaarNumber(v);
              if (validationErrors.aadhaarNumber) setValidationErrors((p) => { const n = { ...p }; delete n.aadhaarNumber; return n; });
            },
          };
          const isPrefilled = isPrefilledField(field.id);
          if (!(field.id in valueMap) || !(field.id in setterMap)) return null;
          return (
            <WelcomeFieldRenderer
              key={field.id}
              field={field}
              value={valueMap[field.id]}
              onChange={setterMap[field.id]}
              error={validationErrors[field.id]}
              disabled={otpSent}
              isPrefilled={isPrefilled}
            />
          );
        })}

          {/* OTP inline with Aadhaar - same row in grid when sent */}
          {otpSent && (
            <div
              ref={otpSectionRef}
              className="animate-in fade-in duration-300"
            >
              <label htmlFor="otp" className="form-label flex items-center gap-2">
                Verification code
              </label>
              <Input
                id="otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                ref={otpInputRef}
                className="enterprise-input text-center tracking-[0.25em] font-mono"
                placeholder="• • • • • •"
                autoFocus
                disabled={isLoading}
              />
              {validationErrors.otp && (
                <p className="error-text mt-1 text-xs">
                  <AlertCircle className="w-3 h-3" />
                  {validationErrors.otp}
                </p>
              )}
              <div className="flex items-center gap-2 mt-1.5">
                <button
                  type="button"
                  className="btn-link text-xs"
                  onClick={() => { setOtpSent(false); setOtp(""); }}
                >
                  Change number
                </button>
                <span className="text-slate-300">|</span>
                <button type="button" className="btn-link text-xs" onClick={requestOtp}>
                  Resend code
                </button>
              </div>
              <p className="text-[10px] text-slate-500 mt-1">Demo: {DEMO_OTP}</p>
            </div>
          )}
        </div>

        {/* Consent - full width */}
        <div className="pt-2 space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <ShieldCheck className="w-4 h-4 text-slate-400" />
            <span className="text-sm font-semibold text-slate-700">Consent</span>
          </div>
          <label className="flex items-start gap-3 cursor-pointer group">
            <Checkbox
              checked={consent}
              onCheckedChange={(v) => {
                const next = v === true;
                setConsent(next);
                if (validationErrors.consent) {
                  setValidationErrors((prev) => { const n = { ...prev }; delete n.consent; return n; });
                }
              }}
              className="mt-0.5 rounded-[var(--radius)] border-gray-300 data-[state=checked]:bg-[var(--primary-bank)] data-[state=checked]:border-[var(--primary-bank)]"
            />
            <span className="text-sm text-gray-600 leading-relaxed">
              {dataFieldsOnly.some((f) => f.id === "aadhaarNumber") && journeyConfig.legalTexts.aadhaarConsent
                ? journeyConfig.legalTexts.aadhaarConsent
                : `I authorize ${config.name} to access my credit information and KYC details for account opening purposes.`}
            </span>
          </label>
          {journeyConfig.prefillOnConsent && Object.keys(prefilledData).some((k) => !["name", "mobileNumber"].includes(k)) && (
            <label className="flex items-start gap-3 cursor-pointer group">
              <Checkbox
                checked={companyPortalConsent}
                onCheckedChange={(v) => {
                  setCompanyPortalConsent(v === true);
                }}
                className="mt-0.5 rounded-[var(--radius)] border-gray-300 data-[state=checked]:bg-[var(--primary-bank)] data-[state=checked]:border-[var(--primary-bank)]"
              />
              <span className="text-sm text-gray-600 leading-relaxed">
                {journeyConfig.legalTexts.companyPortalConsent ||
                  "I consent to fetch my data from my company portal to prefill this application. If I do not consent, I will enter all details manually."}
              </span>
            </label>
          )}
          {validationErrors.consent && (
            <p className="error-text mt-2">
              <AlertCircle className="w-4 h-4" />
              {validationErrors.consent}
            </p>
          )}
        </div>
      </form>
    </StepCard>
  );
}
