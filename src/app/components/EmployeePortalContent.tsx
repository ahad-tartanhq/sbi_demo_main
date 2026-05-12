"use client";

import React from "react";
import { useJourney } from "@/app/context/JourneyContext";
import { PiggyBank, Car, Bell, FileText, X, GraduationCap, Sparkles } from "lucide-react";
import ProductMarketplaceDashboard, { openPersonalLoanJourneyInNewTab } from "@/app/components/shared/ProductMarketplaceDashboard";
import SmartDocumentCollectorModal from "@/app/components/shared/SmartDocumentCollectorModal";
import { cn } from "@/lib/utils";
import { getCurrentEmployeeIdFromJourney, getBreOffersForEmployee, getNudge, clearNudge, getEmployeeOfferNotification, clearEmployeeOfferNotification, getRmNudgeEventsForEmployee, markRmNudgeEventRead, type EmployeeOfferProfile, type NudgePayload, type RmNudgeEvent } from "@/lib/hrmsSync";
import { performRmNudgeResume } from "@/lib/performRmNudgeResume";
import RmNudgeInboxRow from "@/app/components/employee/RmNudgeInboxRow";
import {
    type EmployeeHubJourneyRecord,
    getCompletedHubRecords,
    getInProgressHubRecords,
    openEmployeeLoanJourneyInNewTab,
    isSalaryHubJourneyRecord,
} from "@/lib/employeeJourneyHub";

type EmpPageKey = "dashboard" | "finagent" | "orders";

interface EmployeePortalContentProps {
    activePage: EmpPageKey;
    onNavigate: (page: EmpPageKey) => void;
    /** When in employee portal, which employee is "logged in" (from dropdown). */
    currentEmployeeId?: string | null;
    /** Full employee for offer computation (salary, grade) and nudge resume. */
    currentEmployee?: EmployeeOfferProfile & { id: string; name?: string; email?: string; phone?: string; journey?: string } | null;
    /** Called when employee clicks Resume/Update docs from nudge notification. */
    onResumeFromNudge?: (emp: EmployeeOfferProfile & { id: string; name?: string; email?: string; phone?: string; journey?: string }, startStepId?: string | null) => void;
    /** Called to start a fresh salary account journey for this employee (from employee portal). */
    onStartSalaryJourney?: () => void;
    /** Continue a journey row from My Journey Status (salary or loan). */
    onContinueHubJourney?: (record: EmployeeHubJourneyRecord) => void;
}

export default function EmployeePortalContent({ activePage, onNavigate, currentEmployeeId, currentEmployee, onResumeFromNudge, onStartSalaryJourney, onContinueHubJourney }: EmployeePortalContentProps) {
    const { formData } = useJourney();
    const userName = formData?.name?.split?.(" ")[0] || "Rahul";
    const [showTerms, setShowTerms] = React.useState(false);
    const [showPrivacy, setShowPrivacy] = React.useState(false);
    const [isCollectorOpen, setIsCollectorOpen] = React.useState(false);

    const employeeIdForDashboard = currentEmployeeId ?? getCurrentEmployeeIdFromJourney();
    const [nudge, setNudge] = React.useState<NudgePayload | null>(() => (employeeIdForDashboard ? getNudge(employeeIdForDashboard) : null));
    const [offerNotification, setOfferNotification] = React.useState<{ message: string; at: string } | null>(() => (employeeIdForDashboard ? getEmployeeOfferNotification(employeeIdForDashboard) : null));
    React.useEffect(() => {
        setNudge(employeeIdForDashboard ? getNudge(employeeIdForDashboard) : null);
    }, [employeeIdForDashboard]);
    React.useEffect(() => {
        setOfferNotification(employeeIdForDashboard ? getEmployeeOfferNotification(employeeIdForDashboard) : null);
    }, [employeeIdForDashboard]);
    const [rmNudgeUiTick, setRmNudgeUiTick] = React.useState(0);
    React.useEffect(() => {
        const bump = () => setRmNudgeUiTick((t) => t + 1);
        window.addEventListener("mmfsl-rm-nudge-updated", bump);
        return () => window.removeEventListener("mmfsl-rm-nudge-updated", bump);
    }, []);

    // Application / journey hub status (salary + loan journeys)
    const [appStatus, setAppStatus] = React.useState<"none" | "in_progress" | "completed">("none");
    const refreshHubDerivedStatus = React.useCallback(() => {
        try {
            if (!employeeIdForDashboard) {
                setAppStatus("none");
                return;
            }
            const prog = getInProgressHubRecords(employeeIdForDashboard);
            const done = getCompletedHubRecords(employeeIdForDashboard);
            if (prog.length) setAppStatus("in_progress");
            else if (done.length) setAppStatus("completed");
            else setAppStatus("none");
        } catch {
            setAppStatus("none");
        }
    }, [employeeIdForDashboard]);

    React.useEffect(() => {
        refreshHubDerivedStatus();
        const onStorage = (e: StorageEvent) => {
            const k = e.key || "";
            if (
                k.startsWith("loanJourneyBundle_") ||
                k.startsWith("salaryJourneyBundle_") ||
                k.startsWith("employeeJourneyStatus_") ||
                k === "mmfsl_rm_nudge_events"
            ) {
                refreshHubDerivedStatus();
                if (k === "mmfsl_rm_nudge_events") setRmNudgeUiTick((t) => t + 1);
            }
        };
        window.addEventListener("storage", onStorage);
        const onVis = () => {
            if (document.visibilityState === "visible") refreshHubDerivedStatus();
        };
        document.addEventListener("visibilitychange", onVis);
        return () => {
            window.removeEventListener("storage", onStorage);
            document.removeEventListener("visibilitychange", onVis);
        };
    }, [refreshHubDerivedStatus]);

    const inProgressSalaryRecords = !employeeIdForDashboard
        ? []
        : getInProgressHubRecords(employeeIdForDashboard).filter(isSalaryHubJourneyRecord);

    const rmNudgeEvents = React.useMemo(() => {
        void rmNudgeUiTick;
        if (!employeeIdForDashboard) return [];
        return getRmNudgeEventsForEmployee(employeeIdForDashboard).filter((e) => e.source === "RM_NUDGE");
    }, [employeeIdForDashboard, rmNudgeUiTick]);

    const unreadRmNudgeEvents = React.useMemo(() => rmNudgeEvents.filter((e) => !e.read), [rmNudgeEvents]);

    const handleResumeRmNudge = React.useCallback(
        (ev: RmNudgeEvent) => {
            if (!employeeIdForDashboard) return;
            performRmNudgeResume(ev, {
                employeeId: employeeIdForDashboard,
                currentEmployee: currentEmployee ?? null,
                onNavigateToOrders: () => onNavigate("orders"),
                onContinueHubJourney,
                onResumeFromNudge,
            });
        },
        [currentEmployee, employeeIdForDashboard, onContinueHubJourney, onNavigate, onResumeFromNudge],
    );

    /**
     * Smart handler for "Open Salary Account":
     * - If employee has an in-progress salary application → resume that journey.
     * - Otherwise → start a fresh salary account journey mapped to this employee's journey category.
     */
    const handleOpenSalaryAccount = React.useCallback(() => {
        const empId = employeeIdForDashboard;
        const salaryRec = empId
            ? getInProgressHubRecords(empId).find(isSalaryHubJourneyRecord)
            : undefined;
        if (salaryRec && onContinueHubJourney) {
            onContinueHubJourney(salaryRec);
        } else if (onStartSalaryJourney) {
            onStartSalaryJourney();
        }
    }, [employeeIdForDashboard, onContinueHubJourney, onStartSalaryJourney]);

    if (activePage === "dashboard") {
        const employeeId = employeeIdForDashboard;
        const breOffers = employeeId ? getBreOffersForEmployee(employeeId, currentEmployee ?? undefined) : null;
        const hasOffers = breOffers && breOffers.topUpEligible;

        const showFollowUpsCard =
            !!employeeId &&
            (unreadRmNudgeEvents.length > 0 ||
                inProgressSalaryRecords.length > 0 ||
                (unreadRmNudgeEvents.length === 0 && !!nudge && !!currentEmployee && !!onResumeFromNudge));

        return (
            <div className="space-y-6">
                {offerNotification && employeeId && (
                    <div
                        role="status"
                        className="rounded-2xl border border-emerald-200/90 bg-gradient-to-br from-emerald-50/95 via-white to-white p-4 sm:p-5 shadow-sm shadow-emerald-900/5 flex flex-col gap-4 sm:flex-row sm:items-start"
                    >
                        <div className="flex min-w-0 flex-1 gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                                <Sparkles className="w-5 h-5" aria-hidden />
                            </div>
                            <div className="min-w-0">
                                <p className="text-sm font-semibold text-slate-900">Offers were updated</p>
                                <p className="mt-1 text-sm leading-relaxed text-slate-600">{offerNotification.message}</p>
                                {breOffers && breOffers.topUpEligible && breOffers.topUpAmount && (
                                    <p className="mt-2 text-xs font-semibold text-emerald-800">
                                        Top-up eligibility up to ₹{(breOffers.topUpAmount / 100000).toFixed(1)}L (demo).
                                    </p>
                                )}
                            </div>
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 sm:flex-col sm:items-end">
                            <button
                                type="button"
                                onClick={() => onNavigate("orders")}
                                className="h-9 rounded-lg border border-emerald-200 bg-white px-3 text-xs font-semibold text-emerald-900 hover:bg-emerald-50"
                            >
                                View journeys
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    clearEmployeeOfferNotification(employeeId);
                                    setOfferNotification(null);
                                }}
                                className="h-9 rounded-lg bg-dashboard-primary px-3 text-xs font-semibold text-white hover:opacity-90"
                            >
                                Got it
                            </button>
                        </div>
                    </div>
                )}

                {showFollowUpsCard && (
                    <section
                        className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm shadow-slate-200/50"
                        aria-label="Inbox and follow-ups"
                    >
                        <div className="flex items-start gap-3 border-b border-slate-100 bg-slate-50/90 px-4 py-3.5 sm:px-5">
                            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white shadow-sm ring-1 ring-slate-200/80">
                                <Bell className="h-4 w-4 text-dashboard-primary" aria-hidden />
                            </div>
                            <div className="min-w-0 flex-1">
                                <h2 className="text-sm font-bold tracking-tight text-slate-900">Inbox &amp; follow-ups</h2>
                                <p className="text-xs text-slate-500">RM messages and applications that need attention</p>
                            </div>
                            {unreadRmNudgeEvents.length > 0 && (
                                <span className="shrink-0 rounded-full bg-dashboard-primary px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                                    {unreadRmNudgeEvents.length} new
                                </span>
                            )}
                        </div>

                        <div className="space-y-0 divide-y divide-slate-100">
                            {unreadRmNudgeEvents.length > 0 && employeeId && (
                                <div className="space-y-3 p-4 sm:p-5">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">From your RM</p>
                                    {unreadRmNudgeEvents.map((ev) => (
                                        <RmNudgeInboxRow
                                            key={ev.id}
                                            ev={ev}
                                            compact
                                            onResume={() => handleResumeRmNudge(ev)}
                                            onMarkRead={() => {
                                                markRmNudgeEventRead(ev.id);
                                                setRmNudgeUiTick((t) => t + 1);
                                            }}
                                        />
                                    ))}
                                </div>
                            )}

                            {(inProgressSalaryRecords.length > 0 ||
                                (unreadRmNudgeEvents.length === 0 && nudge && currentEmployee && onResumeFromNudge)) && (
                                <div className="space-y-4 p-4 sm:p-5">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Your applications</p>

                                    {inProgressSalaryRecords.length > 0 && currentEmployee && (
                                        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:flex-row sm:items-center">
                                            <div className="flex min-w-0 flex-1 gap-3">
                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-slate-200">
                                                    <PiggyBank className="h-5 w-5 text-dashboard-primary" aria-hidden />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-semibold text-slate-900">Salary account — in progress</p>
                                                    <p className="mt-0.5 text-sm text-slate-600">Pick up where you left off or upload documents.</p>
                                                </div>
                                            </div>
                                            <div className="flex flex-wrap gap-2 sm:shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const rec = inProgressSalaryRecords[0];
                                                        if (rec && onContinueHubJourney) onContinueHubJourney(rec);
                                                        else if (onResumeFromNudge) onResumeFromNudge(currentEmployee, null);
                                                    }}
                                                    className="h-9 rounded-lg bg-dashboard-primary px-4 text-xs font-semibold text-white hover:opacity-90"
                                                >
                                                    Resume
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setIsCollectorOpen(true)}
                                                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                                                >
                                                    <FileText className="h-3.5 w-3.5" />
                                                    Documents
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {unreadRmNudgeEvents.length === 0 && nudge && currentEmployee && onResumeFromNudge && (
                                        <div className="flex flex-col gap-3 rounded-xl border border-amber-200/90 bg-amber-50/60 p-4 sm:flex-row sm:items-center">
                                            <div className="flex min-w-0 flex-1 gap-3">
                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100">
                                                    <Bell className="h-5 w-5 text-amber-800" aria-hidden />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-semibold text-amber-950">Reminder from your RM</p>
                                                    <p className="mt-0.5 text-sm text-amber-900/90">
                                                        {nudge.message ?? "Your RM asked you to complete your application or submit pending documents."}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex flex-wrap gap-2 sm:shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => onResumeFromNudge(currentEmployee, nudge.startStepId)}
                                                    className="h-9 rounded-lg bg-dashboard-primary px-4 text-xs font-semibold text-white hover:opacity-90"
                                                >
                                                    Resume
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => onResumeFromNudge(currentEmployee, "personal-loan:documentCollection")}
                                                    className="h-9 rounded-lg border border-amber-300/80 bg-white px-3 text-xs font-semibold text-amber-950 hover:bg-amber-100/80"
                                                >
                                                    Update docs
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (employeeId) clearNudge(employeeId);
                                                        setNudge(null);
                                                    }}
                                                    className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium text-amber-900/80 hover:bg-amber-100/60"
                                                >
                                                    <X className="h-3.5 w-3.5" />
                                                    Dismiss
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </section>
                )}
                <ProductMarketplaceDashboard
                    showHero
                    userName={userName}
                    onViewAllOffers={() => onNavigate("orders")}
                    onOpenSalaryAccount={handleOpenSalaryAccount}
                />

                {/* Footer with legal links */}
                <div className="pt-12 pb-6 border-t border-[#E5E7EB] flex flex-col md:flex-row items-center justify-between gap-4">
                    <p className="text-xs text-[#6B7280]">© 2026 State Bank of India. All rights reserved.</p>
                    <div className="flex items-center gap-6">
                        <button onClick={() => setShowTerms(true)} className="text-xs text-[#6B7280] hover:text-dashboard-primary transition-colors">Terms & Conditions</button>
                        <button onClick={() => setShowPrivacy(true)} className="text-xs text-[#6B7280] hover:text-dashboard-primary transition-colors">Privacy Policy</button>
                    </div>
                </div>

                {showTerms && <LegalModal title="Terms & Conditions" content={MFIN_TNC} onClose={() => setShowTerms(false)} />}
                {showPrivacy && <LegalModal title="Privacy Policy" content={MFIN_PP} onClose={() => setShowPrivacy(false)} />}
                <SmartDocumentCollectorModal isOpen={isCollectorOpen} onClose={() => setIsCollectorOpen(false)} />
            </div>
        );
    }

    if (activePage === "finagent") {
        const pref = currentEmployee
            ? {
                employeeId: currentEmployee.id,
                name: currentEmployee.name,
                email: currentEmployee.email,
                phone: currentEmployee.phone,
                mobileNumber: currentEmployee.phone,
            }
            : undefined;

        return (
            <div className="max-w-2xl">
                <h1 className="text-2xl font-bold text-[#111827]">FinAgent</h1>
                <p className="text-sm text-[#6B7280] mt-1 mb-6">AI-powered financial assistant</p>
                <div className="rounded-xl border border-[#E8EAED] bg-white p-8 space-y-6">
                    <div className="text-center">
                        <PiggyBank className="w-12 h-12 text-dashboard-primary mx-auto mb-4" />
                        <p className="text-[#6B7280] mb-2">Get instant answers about your salary account, offers, and more.</p>
                    </div>

                    <div className="space-y-4 pt-2 border-t border-[#E8EAED]">
                        <div className="rounded-lg border border-[#E8EAED] bg-[#FAFBFC] p-5 text-center">
                            <p className="text-sm font-semibold text-[#111827] mb-1">Personal Loan</p>
                            <p className="text-sm text-[#6B7280] mb-4">Quick funds for your goals with State Bank of India personal loan solutions for eligible employees.</p>
                            <button
                                type="button"
                                onClick={() => (pref ? openPersonalLoanJourneyInNewTab(pref) : openPersonalLoanJourneyInNewTab())}
                                className="h-12 px-6 bg-dashboard-primary text-white font-semibold rounded-xl hover:opacity-90 w-full sm:w-auto"
                            >
                                Apply for Personal Loan
                            </button>
                        </div>
                        <div className="rounded-lg border border-[#E8EAED] bg-[#FAFBFC] p-5 text-center">
                            <Car className="w-10 h-10 text-dashboard-primary mx-auto mb-2" />
                            <p className="text-sm font-semibold text-[#111827] mb-1">Auto Loan</p>
                            <p className="text-sm text-[#6B7280] mb-4">Finance a new or pre-owned vehicle with structured auto loan options (demo flow).</p>
                            <button
                                type="button"
                                onClick={() => (pref ? openEmployeeLoanJourneyInNewTab("auto-loan", pref) : openEmployeeLoanJourneyInNewTab("auto-loan"))}
                                className="h-12 px-6 bg-dashboard-primary text-white font-semibold rounded-xl hover:opacity-90 w-full sm:w-auto"
                            >
                                Apply for Auto Loan
                            </button>
                        </div>
                        <div className="rounded-lg border border-[#E8EAED] bg-[#FAFBFC] p-5 text-center">
                            <GraduationCap className="w-10 h-10 text-dashboard-primary mx-auto mb-2" />
                            <p className="text-sm font-semibold text-[#111827] mb-1">Education Loan</p>
                            <p className="text-sm text-[#6B7280] mb-4">Support higher education expenses with education loan journey (demo flow).</p>
                            <button
                                type="button"
                                onClick={() => (pref ? openEmployeeLoanJourneyInNewTab("education-loan", pref) : openEmployeeLoanJourneyInNewTab("education-loan"))}
                                className="h-12 px-6 bg-dashboard-primary text-white font-semibold rounded-xl hover:opacity-90 w-full sm:w-auto"
                            >
                                Apply for Education Loan
                            </button>
                        </div>
                    </div>

                    <div className="pt-6 border-t border-[#E8EAED] flex items-center justify-center gap-6">
                        <button type="button" onClick={() => setShowTerms(true)} className="text-xs text-[#6B7280] hover:text-dashboard-primary transition-colors">Terms & Conditions</button>
                        <button type="button" onClick={() => setShowPrivacy(true)} className="text-xs text-[#6B7280] hover:text-dashboard-primary transition-colors">Privacy Policy</button>
                    </div>
                </div>
            </div>
        );
    }

    if (activePage === "orders") {
        const empId = employeeIdForDashboard;
        const inProgress = empId ? getInProgressHubRecords(empId) : [];
        const completed = empId ? getCompletedHubRecords(empId) : [];

        const journeyIcon = (rec: EmployeeHubJourneyRecord) => {
            if (rec.routeJourneyType === "auto-loan") return Car;
            if (rec.routeJourneyType === "education-loan") return GraduationCap;
            if (rec.routeJourneyType === "personal-loan") return PiggyBank;
            return PiggyBank;
        };

        return (
            <div className="max-w-2xl">
                <h1 className="text-2xl font-bold text-[#111827]">My Journey Status</h1>
                <p className="text-sm text-[#6B7280] mt-1 mb-6">Track your applications and journey progress</p>
                <div className="rounded-xl border border-[#E8EAED] bg-white p-8 space-y-4">
                    {inProgress.length === 0 && completed.length === 0 && (
                        <p className="text-[#6B7280] text-center py-8">
                            No applications yet. Explore{" "}
                            <button type="button" onClick={() => onNavigate("finagent")} className="text-dashboard-primary font-semibold hover:underline">
                                FinAgent
                            </button>
                            {" "}to start a journey, or open a salary account from the dashboard.
                        </p>
                    )}
                    {inProgress.map((rec) => {
                        const Icon = journeyIcon(rec);
                        return (
                            <div key={rec.journeyId} className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl bg-amber-50 border border-amber-200">
                                <Icon className="w-10 h-10 text-amber-600 shrink-0 self-center sm:self-auto" />
                                <div className="flex-1 min-w-0 text-center sm:text-left">
                                    <p className="font-semibold text-[#111827]">{rec.journeyName} — In progress</p>
                                    <p className="text-sm text-[#6B7280]">Complete your application</p>
                                </div>
                                <div className="flex flex-wrap gap-2 justify-center sm:justify-end">
                                    <button
                                        type="button"
                                        onClick={() => setIsCollectorOpen(true)}
                                        className="h-9 px-4 border border-amber-300 bg-white text-amber-900 text-sm font-semibold rounded-lg hover:bg-amber-100"
                                    >
                                        Smart document collector
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (onContinueHubJourney) onContinueHubJourney(rec);
                                        }}
                                        className="h-9 px-4 bg-dashboard-primary text-white text-sm font-semibold rounded-lg"
                                    >
                                        Continue
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                    {completed.map((rec) => {
                        const Icon = journeyIcon(rec);
                        return (
                            <div key={`done-${rec.journeyId}`} className="flex items-center gap-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                                <Icon className="w-10 h-10 text-emerald-600 shrink-0" />
                                <div>
                                    <p className="font-semibold text-[#111827]">{rec.journeyName} — Submitted</p>
                                    <p className="text-sm text-[#6B7280]">We will get in touch shortly</p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    }

    return (
        <>
            {showTerms && <LegalModal title="Terms & Conditions" content={MFIN_TNC} onClose={() => setShowTerms(false)} />}
            {showPrivacy && <LegalModal title="Privacy Policy" content={MFIN_PP} onClose={() => setShowPrivacy(false)} />}
        </>
    );
}

function LegalModal({ title, content, onClose }: { title: string; content: string; onClose: () => void }) {
    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
            <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[85vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
                <div className="px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between bg-[#F9FAFB]">
                    <h3 className="text-lg font-bold text-[#111827]">{title}</h3>
                    <button type="button" onClick={onClose} className="p-2 rounded-xl text-[#6B7280] hover:bg-[#F3F4F6] transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto p-8 prose prose-sm max-w-none">
                    <div className="whitespace-pre-wrap text-sm leading-relaxed text-[#374151]">
                        {content}
                    </div>
                </div>
                <div className="px-6 py-4 border-t border-[#E5E7EB] flex justify-end bg-[#F9FAFB]">
                    <button type="button" onClick={onClose} className="h-10 px-6 rounded-xl text-sm font-bold text-white bg-dashboard-primary hover:opacity-90 shadow-lg shadow-dashboard-primary/20 transition-all">
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}

const MFIN_TNC = `Legal Notice
VISITORS TO THIS WEB SITE ARE BOUND BY THE FOLLOWING TERMS AND CONDITIONS. (‘TERMS’) PLEASE READ THIS DOCUMENT CAREFULLY BEFORE CONTINUING TO USE THIS SITE. IF YOU DO NOT AGREE WITH ANY OF THESE TERMS, PLEASE DO NOT USE THIS SITE. IF YOU HAVE ANY QUERIES ABOUT THESE TERMS, PLEASE CONTACT YOUR STATE BANK OF INDIA RELATIONSHIP MANAGER OR VISIT WWW.SBI.CO.IN

Disclaimer of Warranties, Inaccuracies or Errors | State Bank of India Disclaimer | Availability | Third Party Interaction and Links to Third Party Sites | Copyrights | Trademarks | General Terms and Conditions | Applicable Law and Jurisdiction

Although State Bank of India tries to ensure that all information and recommendations, whether in relation to the products, services, offerings or otherwise (hereinafter ‘Information’) provided as part of this website is correct at the time of its inclusion on the web site, State Bank of India does not guarantee the accuracy of the Information. State Bank of India makes no representations or warranties as to the completeness or accuracy of the Information.

THIS WEBSITE IS PROVIDED TO YOU ON AN “AS IS” AND “WHERE-IS” BASIS, WITHOUT ANY WARRANTY. STATE BANK OF INDIA MAKES NO REPRESENTATIONS OR WARRANTIES, EITHER EXPRESSED, IMPLIED, STATUTORY OR OTHERWISE OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, OR NON-INFRINGEMENT OF THIRD PARTY RIGHTS.

Copyrights
This web site contains material, including text, graphics and sound, which is protected by copyright and/or other intellectual property rights. All copyright and other intellectual property rights in this material are either owned by State Bank of India or have been licensed to State Bank of India by the owner(s) of those rights.

You may:
• use and display the materials only on your personal computer only for personal use.
• print copies of the information on this site for your personal use.

Trademarks
The State Bank of India name, marks, and all products and logos denoted with TM are trademarks or registered trademarks of State Bank of India or its affiliates.

General Terms and Conditions
State Bank of India does not routinely monitor your postings to the web site but reserves the right to do so. State Bank of India reserves the right to terminate access to this web site at any time and without notice.

Applicable Law and Jurisdiction
These terms and conditions are governed by and to be interpreted in accordance with laws of India. Any dispute shall be submitted to the jurisdiction of the courts located at Mumbai, India.`;

const MFIN_PP = `Objective:
State Bank of India may collect and store information about you when you visit our site, use our services, or view our online advertisements. The information which State Bank of India collects and store during normal use of the site is used to monitor use of the site and to help further development of our products and services.

Scope:
This policy applies to information collected by State Bank of India through its websites.

Collected Information:
State Bank of India may collect personal information that you submit to us through the Services, which include:
• Name;
• Home address;
• Email address;
• Telephone number;
• Date of birth;
• Financial information such as income, assets and investment background;
• Documents that you provide to us to verify your identity.

Use of collected Personal Information:
State Bank of India may use the personal information that is collected from you to provide requested products and services and for our internal business purposes, including responding to your requests, processing transactions, and providing transaction-related services.

How We Share Personal Information:
We may share personal information with organizations or individuals that perform functions on our behalf. We may also share personal information in response to a court order or as otherwise required by law.

Personal Information Protection:
State Bank of India use commercially reasonable security measures (including physical, electronic and procedural measures) to help safeguard personal information against loss, misuse, damage or modification and unauthorized access or disclosure.

Privacy Policy Changes:
We reserve the right to change or update this policy at any time by placing a prominent notice on our site.`;
