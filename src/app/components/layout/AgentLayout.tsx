"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HelpCircle, Settings2, Globe, Shield, CreditCard, Calendar, ArrowLeft, Smartphone, Monitor } from "lucide-react";
import { useBranding } from "@/app/context/BrandingContext";
import { useJourneyConfig } from "@/app/context/JourneyConfigContext";
import { useJourney } from "@/app/context/JourneyContext";
import JourneyProgressBar from "./JourneyProgressBar";
import NtbConversationalShell from "./NtbConversationalShell";
import NtbTaskProgressSidebar from "./NtbTaskProgressSidebar";
import { NtbConversationalLayoutProvider } from "@/app/context/NtbConversationalLayoutContext";
import { NtbViewportFitProvider } from "@/app/context/NtbViewportFitContext";
import { cn } from "@/lib/utils";
import { Button } from "@/app/components/ui/button";
import { SbiSidebarSymbol } from "@/app/components/branding/SbiOfficialLogo";
import { JourneyPhonePreviewProvider } from "@/app/context/JourneyPhonePreviewContext";

export default function AgentLayout({ children }: { children: React.ReactNode }) {
    const { config } = useBranding();
    const { config: journeyConfig } = useJourneyConfig();
  const { bottomBarContent, showDashboard, currentStepIndex, journeyType, prevStep, journeySteps, ntbRmConversationalUi } = useJourney();
    const [isConfigOpen, setIsConfigOpen] = useState(false);
    const [isStepperGlassy, setIsStepperGlassy] = useState(false);
    const [viewMode, setViewMode] = useState<"desktop" | "mobile">("desktop");
    const [showViewSwitcher, setShowViewSwitcher] = useState(false);
    const scrollRef = useRef<HTMLDivElement | null>(null);

    const showBackButton = useMemo(() => {
        if (showDashboard || currentStepIndex <= 0) return false;
        const currentStepId = journeySteps[currentStepIndex]?.id;
        // Don't show back button on complete steps
        return !String(currentStepId || "").endsWith(":complete") && !String(currentStepId || "").endsWith(":avComplete");
    }, [showDashboard, currentStepIndex, journeySteps]);
    const showBottomBar = useMemo(() => !!bottomBarContent || showBackButton, [bottomBarContent, showBackButton]);
    const isPhoneJourney = viewMode === "mobile" && !showDashboard;
    const reserveOuterBottomPad = showBottomBar && !isPhoneJourney;
    
    /** Desktop “conversational” chrome: assistant column + task rail; replaces linear stepper when enabled. */
    const conversationalDesktop = useMemo(() => {
        if (showDashboard || viewMode !== "desktop" || !journeyType) return false;
        const layoutOn = journeyConfig.conversationalJourneyLayout !== false;
        const rmNtbOverride = ntbRmConversationalUi && journeyType === "ntb";
        return layoutOn || rmNtbOverride;
    }, [showDashboard, viewMode, journeyType, journeyConfig.conversationalJourneyLayout, ntbRmConversationalUi]);

    /** Desktop NTB conversational: fixed viewport, no page scroll — 3-column split. */
    const ntbDesktopViewportFit = Boolean(conversationalDesktop && journeyType === "ntb");

    const showStepper = useMemo(() => {
        if (showDashboard || viewMode === "mobile") return false;
        if (conversationalDesktop) return false;
        const currentStepId = journeySteps[currentStepIndex]?.id || "";
        // Hide stepper for all DAV steps (they all start with av)
        if (currentStepId.includes(":av")) return false;
        return true;
    }, [showDashboard, currentStepIndex, journeySteps, viewMode, conversationalDesktop]);

    const handleScroll = useCallback(() => {
        const el = scrollRef.current;
        if (!el) return;
        const next = el.scrollTop > 6;
        setIsStepperGlassy((prev) => (prev === next ? prev : next));
    }, []);

    // Always reset scroll between steps/journeys (don't preserve previous step scroll).
    useEffect(() => {
        const el = scrollRef.current;
        if (!el) return;

        // Ensure we reset after content/layout updates.
        const raf = window.requestAnimationFrame(() => {
            el.scrollTo({ top: 0, left: 0, behavior: "auto" });
            setIsStepperGlassy(false);
        });

        return () => window.cancelAnimationFrame(raf);
    }, [currentStepIndex, showDashboard, journeyType]);

    return (
        <div
            className={cn(
                "flex h-screen w-full text-slate-900 font-sans overflow-hidden relative transition-all duration-300",
                config.preset === 'neobrutalist' ? "bg-white" : "bg-[#fcfdfe]"
            )}
            style={{
                '--primary-bank': config.primary,
                '--radius-bank': `${config.borderRadius}px`,
                '--glass-opacity': config.glassOpacity,
                fontFamily: config.fontFamily
            } as any}
        >
            {/* Journey builder disabled - no WhitelabelModal */}

            {/* Main Center Area */}
            <main className="flex-1 flex flex-col relative overflow-hidden h-full min-h-0 z-10 bg-transparent">

                {/* Glass Top Header - Modular Sizing */}
                <header className={cn(
                    "flex items-center justify-between px-4 md:px-6 lg:px-10 flex-shrink-0 z-30 fixed top-0 left-0 right-0 transition-all duration-200 gap-4 h-[var(--journey-header-h)]",
                    config.preset === 'neobrutalist' ? "bg-white border-b-4 border-black" : "bg-white border-b border-slate-200",
                    "shadow-sm"
                )}
                style={{
                    height: "calc(var(--journey-header-h) + env(safe-area-inset-top))",
                    paddingTop: "env(safe-area-inset-top)",
                }}>
                    <div className="flex items-center gap-4 min-w-0">
                        <div className="flex items-center gap-3 min-w-0">
                            <div
                                onClick={() => setShowViewSwitcher(!showViewSwitcher)}
                                className={cn(
                                    "flex items-center justify-center shrink-0 cursor-pointer transition-all duration-150 active:scale-95",
                                    config.preset === 'neobrutalist'
                                        ? "shadow-[4px_4px_0_0_#000] border-2 border-black bg-white px-2 py-1 font-semibold h-[calc(var(--journey-header-h)-16px)] max-h-10 w-auto"
                                        : "max-h-11",
                                )}
                                style={
                                    config.preset === 'neobrutalist'
                                        ? { borderRadius: '0px' }
                                        : undefined
                                }
                                title="Click to switch between desktop and mobile view"
                            >
                                <SbiSidebarSymbol priority />
                            </div>
                        </div>

                    </div>

                    <div className="flex-1" />
                    
                    {/* View Mode Switcher - Hidden by default, shows when logo clicked */}
                    {!showDashboard && showViewSwitcher && (
                        <div className="flex items-center gap-2 bg-slate-100 rounded-lg p-1 shadow-sm">
                            <button
                                onClick={() => setViewMode("desktop")}
                                className={cn(
                                    "flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                                    viewMode === "desktop"
                                        ? "bg-white text-slate-900 shadow-sm"
                                        : "text-slate-500 hover:text-slate-700"
                                )}
                            >
                                <Monitor className="w-4 h-4" />
                                Desktop
                            </button>
                            <button
                                onClick={() => setViewMode("mobile")}
                                className={cn(
                                    "flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                                    viewMode === "mobile"
                                        ? "bg-white text-slate-900 shadow-sm"
                                        : "text-slate-500 hover:text-slate-700"
                                )}
                            >
                                <Smartphone className="w-4 h-4" />
                                Mobile
                            </button>
                        </div>
                    )}
                </header>

                {/* Fixed Stepper (stays visible while scrolling) */}
                {showStepper && (
                    <div
                        className={cn(
                            "fixed left-0 right-0 z-[60]",
                            "transition-colors duration-150"
                        )}
                        style={{
                            top: "calc(var(--journey-header-h) + env(safe-area-inset-top))",
                            height: "var(--journey-stepper-h)",
                            background: isStepperGlassy ? "rgba(255,255,255,0.78)" : "transparent",
                            backdropFilter: isStepperGlassy ? "blur(14px)" : "none",
                            WebkitBackdropFilter: isStepperGlassy ? "blur(14px)" : "none",
                            borderBottom: isStepperGlassy ? "1px solid rgba(226,232,240,0.7)" : "1px solid transparent",
                        }}
                    >
                        <div className="h-full px-4 md:px-6 lg:px-10 flex items-center">
                            <div className="w-full max-w-[1400px] mx-auto">
                                <JourneyProgressBar />
                            </div>
                        </div>
                    </div>
                )}

                <div
                    ref={scrollRef}
                    onScroll={handleScroll}
                    className={cn(
                        "flex-1 min-h-0 w-full min-w-0 max-w-full overflow-x-hidden relative flex flex-col items-stretch",
                        ntbDesktopViewportFit
                            ? "overflow-hidden p-2 md:p-2"
                            : "overflow-y-auto p-2 md:p-4 lg:p-5",
                        reserveOuterBottomPad
                            ? "pb-[calc(var(--journey-bottom-bar-h)+env(safe-area-inset-bottom)+0.75rem)]"
                            : "pb-[calc(env(safe-area-inset-bottom)+0.75rem)]"
                    )}
                    style={{
                        paddingTop: showStepper
                            ? "calc(var(--journey-header-h) + env(safe-area-inset-top) + var(--journey-stepper-h) + 0.75rem)"
                            : "calc(var(--journey-header-h) + env(safe-area-inset-top) + 0.75rem)",
                        backgroundColor: journeyType === 'personal-loan' ? 'white' : 'transparent'
                    }}
                >
                    {/* Journey Background - SBI-themed gradient */}
                    {journeyType !== 'personal-loan' && viewMode === 'desktop' && (
                        <div
                            className="absolute inset-0 z-0 pointer-events-none"
                            style={{
                                background: "linear-gradient(to bottom, #fff5f5 0%, #f0f2f8 50%, #e8eaf2 100%)",
                            }}
                        />
                    )}

                    {/* iPhone mockup: journey + bottom actions stay INSIDE the device frame */}
                    {viewMode === 'mobile' && !showDashboard && (
                        <div className="relative z-10 flex min-h-full w-full max-w-[100vw] items-center justify-center py-2">
                            <div className="relative mx-auto h-[min(740px,calc(100dvh-var(--journey-header-h)-2rem))] w-[min(375px,calc(100vw-1rem))] overflow-hidden rounded-[3.5rem] border-[12px] border-[#1a1a1a] bg-[#1a1a1a] shadow-[0_40px_100px_-20px_rgba(0,0,0,0.5)] transition-all duration-500">
                                <div className="absolute -inset-2 -z-10 rounded-[3.8rem] bg-gradient-to-b from-slate-600/20 to-slate-900/20 blur-md" />
                                <div className="absolute -left-[14px] top-[100px] h-[35px] w-[4px] rounded-l-md border-r border-white/5 bg-[#1a1a1a]" />
                                <div className="absolute -left-[14px] top-[150px] h-[65px] w-[4px] rounded-l-md border-r border-white/5 bg-[#1a1a1a]" />
                                <div className="absolute -left-[14px] top-[225px] h-[65px] w-[4px] rounded-l-md border-r border-white/5 bg-[#1a1a1a]" />
                                <div className="absolute -right-[14px] top-[160px] h-[90px] w-[4px] rounded-r-md border-l border-white/5 bg-[#1a1a1a]" />

                                <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[2.8rem] bg-white">
                                    <div className="absolute left-1/2 top-2 z-50 -translate-x-1/2">
                                        <div className="flex h-[28px] w-[100px] items-center justify-end gap-2 rounded-full bg-dashboard-primary pr-3">
                                            <div className="flex h-4 w-4 items-center justify-center rounded-full bg-white/20 ring-1 ring-white/30">
                                                <div className="h-1.5 w-1.5 rounded-full bg-blue-900/40 blur-[1px]" />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="absolute left-0 right-0 top-0 z-40 flex h-10 items-end justify-between bg-white/80 px-6 pb-1 backdrop-blur-sm">
                                        <div className="text-[12px] font-black text-black">9:41</div>
                                        <div className="flex items-center gap-1.5">
                                            <div className="flex gap-0.5">
                                                <div className="h-1.5 w-0.5 rounded-full bg-black" />
                                                <div className="h-2 w-0.5 rounded-full bg-black" />
                                                <div className="h-2.5 w-0.5 rounded-full bg-black" />
                                                <div className="h-3 w-0.5 rounded-full bg-black" />
                                            </div>
                                            <span className="text-[10px] font-black">5G</span>
                                            <div className="relative flex h-2.5 w-5 items-center rounded-[3px] border border-black/30 px-0.5">
                                                <div className="h-full w-[70%] rounded-[1px] bg-black" />
                                                <div className="absolute -right-[3px] top-1/2 h-[3px] w-[2px] -translate-y-1/2 rounded-r-sm bg-black/30" />
                                            </div>
                                        </div>
                                    </div>

                                    <JourneyPhonePreviewProvider>
                                        <div className="flex min-h-0 flex-1 flex-col pt-10">
                                            <div className="journey-phone-canvas min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-slate-50 no-scrollbar">
                                                {children}
                                            </div>
                                            {showBottomBar && (
                                                <div
                                                    className={cn(
                                                        "shrink-0 border-t bg-white",
                                                        config.preset === "neobrutalist" ? "border-t-4 border-black" : "border-slate-200",
                                                    )}
                                                    style={{
                                                        minHeight: "var(--journey-bottom-bar-h)",
                                                        paddingBottom: "max(0.35rem, env(safe-area-inset-bottom))",
                                                    }}
                                                >
                                                    <div className="flex h-full w-full items-center justify-between gap-2 px-2 sm:px-3">
                                                        {showBackButton ? (
                                                            <Button
                                                                type="button"
                                                                variant="outline"
                                                                onClick={prevStep}
                                                                className="h-9 shrink-0 border-slate-200 px-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                                            >
                                                                <ArrowLeft className="mr-1 h-4 w-4" />
                                                                Back
                                                            </Button>
                                                        ) : (
                                                            <div className="shrink-0" />
                                                        )}
                                                        <div className="flex min-w-0 flex-1 justify-end">{bottomBarContent}</div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </JourneyPhonePreviewProvider>

                                    <div className="pointer-events-none absolute bottom-1.5 left-1/2 z-50 w-32 -translate-x-1/2 rounded-full bg-black/10" style={{ height: "6px" }} />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Desktop View */}
                    {viewMode === 'desktop' && (
                        <div
                            className={cn(
                                "desktop-view w-full flex flex-col transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 relative z-10 min-h-0",
                                showDashboard
                                    ? (config.modules.headerSize === 'large'
                                        ? "max-w-full xl:max-w-[1700px] 2xl:max-w-[1800px]"
                                        : "max-w-full lg:max-w-[1500px]")
                                    : conversationalDesktop
                                        ? cn(
                                              "w-full min-w-0 max-w-full mx-auto px-2 sm:px-3",
                                              ntbDesktopViewportFit && "flex flex-1 min-h-0 flex-col overflow-hidden px-1 sm:px-2",
                                          )
                                        : "w-full max-w-[1400px] mx-auto px-2 sm:px-4"
                            )}
                        >
                            {conversationalDesktop ? (
                                <NtbConversationalLayoutProvider value={true}>
                                    {ntbDesktopViewportFit ? (
                                        <NtbViewportFitProvider value={true}>
                                            <div className="grid min-h-0 w-full flex-1 grid-cols-1 gap-2 overflow-hidden lg:grid-cols-[minmax(0,12.5rem)_minmax(0,1fr)_minmax(0,11rem)] lg:gap-2">
                                                <NtbConversationalShell assistantRail />
                                                <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                                                    <span className="shrink-0 border-b border-slate-100/90 px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                                                        Your task
                                                    </span>
                                                    <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-1 pb-1 pt-1 sm:px-2">
                                                        {children}
                                                    </div>
                                                </div>
                                                <NtbTaskProgressSidebar compact />
                                            </div>
                                        </NtbViewportFitProvider>
                                    ) : (
                                        <div className="flex w-full min-w-0 max-w-full flex-col gap-3 lg:flex-row lg:items-start lg:gap-4">
                                            <NtbConversationalShell>{children}</NtbConversationalShell>
                                            <NtbTaskProgressSidebar />
                                        </div>
                                    )}
                                </NtbConversationalLayoutProvider>
                            ) : (
                                children
                            )}
                        </div>
                    )}
                </div>

                {/* Fixed Bottom Action Bar (desktop journey only — mobile preview uses in-device bar) */}
                {showBottomBar && !isPhoneJourney && (
                    <div
                        className={cn(
                            "fixed left-0 right-0 bottom-0 z-40",
                            config.preset === "neobrutalist"
                                ? "bg-white border-t-4 border-black"
                                : "bg-white border-t border-slate-200"
                        )}
                        style={{ height: "var(--journey-bottom-bar-h)" }}
                    >
                        <div
                            className="h-full max-w-[1400px] w-full mx-auto px-4 md:px-6 lg:px-10 flex items-center justify-between gap-3"
                            style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
                        >
                            {showBackButton ? (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={prevStep}
                                    className="h-10 px-3 text-xs font-semibold border-slate-200 text-slate-700 hover:bg-slate-50 shrink-0"
                                >
                                    <ArrowLeft className="w-4 h-4 mr-1" />
                                    Back
                                </Button>
                            ) : (
                                <div className="shrink-0" />
                            )}
                            <div className="flex-1 min-w-0 flex justify-end">
                                {bottomBarContent}
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
