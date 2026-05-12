"use client";

import React from "react";
import { X, Send, Bot, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { buildPortalSalaryPrefilled, type PortalSalaryEmployeeShape } from "@/lib/employeeSalaryJourneyPrefill";

type ChatRole = "assistant" | "user";

export type ChatLine = { id: string; role: ChatRole; content: string };

const PINCODE_HINT: Record<string, { city: string; state: string }> = {
    "560102": { city: "Bengaluru", state: "Karnataka" },
    "122003": { city: "Gurugram", state: "Haryana" },
    "400069": { city: "Mumbai", state: "Maharashtra" },
    "500084": { city: "Hyderabad", state: "Telangana" },
    "700091": { city: "Kolkata", state: "West Bengal" },
};

const INCOME_BANDS: Record<string, string> = {
    "1": "0-5L",
    "2": "5-10L",
    "3": "10-15L",
    "4": "15-25L",
    "5": "25L+",
};

type StepDef = {
    id: string;
    prompt: string;
    validate: (raw: string) => string | null;
    apply: (raw: string, prev: Record<string, unknown>) => Record<string, unknown>;
};

function stepsForPrefill(base: Record<string, unknown>): StepDef[] {
    const hintName = base.name ? ` We already have **${base.name}** from HR — you can confirm or correct it.` : "";
    const hintMobile = base.mobileNumber ? ` On file: **${String(base.mobileNumber)}**.` : "";
    return [
        {
            id: "intro",
            prompt:
                "Hi — I’m **FinAgent**, your State Bank of India assistant. I’ll guide you through opening a **Corporate Salary Account** (New-to-Bank flow) one answer at a time, like a chat.\n\nWhen we’re done, I’ll take you into the full journey with everything you’ve shared here already filled in.\n\n**Demo tip:** at the OTP step later, use **123456**.\n\nReady? What is your **full legal name** as it should appear on the account?" +
                hintName,
            validate: (s) => (s.trim().length < 2 ? "Please enter your full name." : null),
            apply: (s, p) => ({ ...p, name: s.trim() }),
        },
        {
            id: "mobile",
            prompt: `Thanks. What is your **10-digit mobile number** (without country code)?${hintMobile}`,
            validate: (s) => {
                const d = s.replace(/\D/g, "");
                return d.length !== 10 ? "Enter a valid 10-digit Indian mobile number." : null;
            },
            apply: (s, p) => ({ ...p, mobileNumber: s.replace(/\D/g, ""), phone: s.replace(/\D/g, "") }),
        },
        {
            id: "dob",
            prompt: "What is your **date of birth**? Use **YYYY-MM-DD** (example: 1994-08-15).",
            validate: (s) => {
                const t = s.trim();
                if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return "Use the format YYYY-MM-DD.";
                const d = new Date(t + "T12:00:00");
                if (Number.isNaN(d.getTime())) return "That doesn’t look like a valid date.";
                return null;
            },
            apply: (s, p) => ({ ...p, dob: s.trim() }),
        },
        {
            id: "email",
            prompt: "What **email address** should we use for account updates?",
            validate: (s) => {
                const t = s.trim();
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return "Enter a valid email address.";
                return null;
            },
            apply: (s, p) => ({ ...p, email: s.trim() }),
        },
        {
            id: "pan",
            prompt: "Please share your **PAN** (10 characters, e.g. ABCDE1234F).",
            validate: (s) => {
                const u = s.trim().toUpperCase();
                return /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(u) ? null : "Enter a valid PAN.";
            },
            apply: (s, p) => ({ ...p, pan: s.trim().toUpperCase() }),
        },
        {
            id: "aadhaar",
            prompt: "Enter your **12-digit Aadhaar number** (we’ll use it only for regulated e-KYC in the next screens).",
            validate: (s) => {
                const d = s.replace(/\D/g, "");
                return d.length !== 12 ? "Aadhaar must be 12 digits." : null;
            },
            apply: (s, p) => ({ ...p, aadhaarNumber: s.replace(/\D/g, "") }),
        },
        {
            id: "uidaiConsent",
            prompt:
                "Do you **consent to Aadhaar-based e-KYC** with UIDAI for identity verification? Reply **yes** or **no**.",
            validate: (s) => {
                const v = s.trim().toLowerCase();
                if (!["y", "yes", "n", "no"].includes(v)) return 'Reply with **yes** or **no**.';
                return null;
            },
            apply: (s, p) => {
                const v = s.trim().toLowerCase();
                const ok = v === "y" || v === "yes";
                return { ...p, ekycUidaiConsent: ok };
            },
        },
        {
            id: "address",
            prompt: "What is your **current residential address** (one line is fine for now)?",
            validate: (s) => (s.trim().length < 8 ? "Please enter a clearer address (at least a few words)." : null),
            apply: (s, p) => {
                const line = s.trim();
                return {
                    ...p,
                    currentAddress: line,
                    permanentAddressLine1: line,
                    communicationAddressLine1: line,
                };
            },
        },
        {
            id: "pincode",
            prompt: "What is your **6-digit communication PIN code**?",
            validate: (s) => {
                const d = s.replace(/\D/g, "");
                return d.length !== 6 ? "Enter a valid 6-digit PIN code." : null;
            },
            apply: (s, p) => {
                const pin = s.replace(/\D/g, "");
                const hint = PINCODE_HINT[pin];
                const next: Record<string, unknown> = {
                    ...p,
                    permanentAddressPincode: pin,
                    communicationAddressPincode: pin,
                    jobLocationPincode: pin,
                };
                if (hint) {
                    next.permanentAddressCity = hint.city;
                    next.permanentAddressState = hint.state;
                    next.communicationAddressCity = hint.city;
                    next.communicationAddressState = hint.state;
                }
                return next;
            },
        },
        {
            id: "mother",
            prompt: "What is your **mother’s full name** (as per KYC norms)?",
            validate: (s) => (s.trim().length < 2 ? "Please enter your mother’s name." : null),
            apply: (s, p) => ({ ...p, motherName: s.trim() }),
        },
        {
            id: "income",
            prompt:
                "Which **annual income band** fits you best? Reply with **1–5**:\n\n1 — Up to ₹5L\n2 — ₹5L – ₹10L\n3 — ₹10L – ₹15L\n4 — ₹15L – ₹25L\n5 — ₹25L+",
            validate: (s) => {
                const k = s.trim();
                return INCOME_BANDS[k] ? null : "Reply with a number from **1** to **5**.";
            },
            apply: (s, p) => ({ ...p, incomeRange: INCOME_BANDS[s.trim()] }),
        },
        {
            id: "nominee",
            prompt:
                "Almost done. Who should be the **primary nominee** for your account? (Relation will be next.) Type **skip** if you want to add this later in the form.",
            validate: (s) => (s.trim().length < 1 ? "Enter a nominee name or **skip**." : null),
            apply: (s, p) => {
                if (s.trim().toLowerCase() === "skip") {
                    return { ...p, wantsNominee: false };
                }
                return { ...p, wantsNominee: true, nomineeName: s.trim() };
            },
        },
        {
            id: "nomineeRelation",
            prompt: "What is your **relationship** to the nominee (e.g. Spouse, Father, Mother)? Type **skip** if you skipped the nominee.",
            validate: (s) => (s.trim().length < 1 ? "Enter a relationship or **skip**." : null),
            apply: (s, p) => {
                if (s.trim().toLowerCase() === "skip" || p.wantsNominee === false) {
                    return { ...p, wantsNominee: false, nomineeRelation: "" };
                }
                return { ...p, nomineeRelation: s.trim() };
            },
        },
    ];
}

export interface SalaryAccountFinAgentChatModalProps {
    isOpen: boolean;
    onClose: () => void;
    employee: PortalSalaryEmployeeShape | null | undefined;
    onFlowComplete: (patch: Record<string, unknown>) => void;
}

export default function SalaryAccountFinAgentChatModal({ isOpen, onClose, employee, onFlowComplete }: SalaryAccountFinAgentChatModalProps) {
    const [messages, setMessages] = React.useState<ChatLine[]>([]);
    const [stepIndex, setStepIndex] = React.useState(0);
    const [collected, setCollected] = React.useState<Record<string, unknown>>({});
    const [input, setInput] = React.useState("");
    const [error, setError] = React.useState<string | null>(null);
    const [done, setDone] = React.useState(false);
    const listRef = React.useRef<HTMLDivElement>(null);
    const basePrefill = React.useMemo(() => buildPortalSalaryPrefilled(employee ?? null), [employee]);

    const steps = React.useMemo(() => stepsForPrefill(basePrefill), [basePrefill]);

    React.useEffect(() => {
        if (!isOpen) return;
        setMessages([]);
        setStepIndex(0);
        setCollected({ ...basePrefill });
        setInput("");
        setError(null);
        setDone(false);
        const first = steps[0];
        if (first) {
            setMessages([{ id: `a-${Date.now()}`, role: "assistant", content: first.prompt }]);
        }
    }, [isOpen, steps]);

    React.useEffect(() => {
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
    }, [messages]);

    const advance = React.useCallback(
        (userText: string, nextIndex: number, nextCollected: Record<string, unknown>) => {
            setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: "user", content: userText }]);
            setCollected(nextCollected);
            if (nextIndex >= steps.length) {
                setDone(true);
                setTimeout(() => {
                    const consentPatch = {
                        ...nextCollected,
                        companyPortalConsent: true,
                        finAgentSalaryChatCompleted: true,
                    };
                    onFlowComplete(consentPatch);
                }, 600);
                setMessages((prev) => [
                    ...prev,
                    {
                        id: `a-${Date.now() + 1}`,
                        role: "assistant",
                        content:
                            "Perfect — I’ve captured your details. **Opening your Corporate Salary Account journey now** in conversational mode. When you see the OTP step, use **123456** in this demo.",
                    },
                ]);
                return;
            }
            setTimeout(() => {
                const nextStep = steps[nextIndex];
                if (nextStep) {
                    setMessages((prev) => [...prev, { id: `a-${Date.now()}`, role: "assistant", content: nextStep.prompt }]);
                    setStepIndex(nextIndex);
                }
            }, 450);
        },
        [onFlowComplete, steps],
    );

    const submit = React.useCallback(() => {
        if (!isOpen || done) return;
        const step = steps[stepIndex];
        if (!step) return;
        const raw = input;
        const err = step.validate(raw);
        if (err) {
            setError(err);
            return;
        }
        setError(null);
        setInput("");
        const nextCollected = step.apply(raw, collected);
        advance(raw, stepIndex + 1, nextCollected);
    }, [advance, collected, done, input, isOpen, stepIndex, steps]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-[280] flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="finagent-chat-title"
        >
            <div className="flex h-[min(720px,calc(100vh-2rem))] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xl shadow-slate-900/20">
                <header className="flex items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-slate-900 via-slate-800 to-dashboard-primary px-4 py-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
                            <Sparkles className="h-5 w-5 text-amber-200" aria-hidden />
                        </div>
                        <div className="min-w-0">
                            <h2 id="finagent-chat-title" className="truncate text-sm font-bold text-white">
                                FinAgent — Salary Account
                            </h2>
                            <p className="truncate text-[11px] font-medium text-white/75">Chat-guided NTB onboarding</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl p-2 text-white/90 hover:bg-white/10"
                        aria-label="Close"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </header>

                <div ref={listRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-slate-50 px-4 py-4">
                    {messages.map((m) => (
                        <div
                            key={m.id}
                            className={cn("flex gap-2", m.role === "user" ? "justify-end" : "justify-start")}
                        >
                            {m.role === "assistant" ? (
                                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-dashboard-primary text-white shadow-sm">
                                    <Bot className="h-4 w-4" aria-hidden />
                                </div>
                            ) : (
                                <span className="w-8 shrink-0" />
                            )}
                            <div
                                className={cn(
                                    "max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm whitespace-pre-wrap",
                                    m.role === "user"
                                        ? "rounded-tr-md border border-dashboard-primary-dark/30 bg-dashboard-primary text-white shadow-md shadow-dashboard-primary/20 [&_*]:!text-white"
                                        : "rounded-tl-md border border-slate-200/80 bg-white text-slate-700",
                                )}
                            >
                                {splitBold(m.content, { strongClassName: m.role === "user" ? "font-semibold !text-white" : "font-semibold text-slate-900" })}
                            </div>
                        </div>
                    ))}
                </div>

                <div className="border-t border-slate-100 bg-white px-4 py-3">
                    {error ? <p className="mb-2 text-xs font-medium text-red-600">{error}</p> : null}
                    <div className="flex gap-2">
                        <textarea
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" && !e.shiftKey) {
                                    e.preventDefault();
                                    submit();
                                }
                            }}
                            disabled={done}
                            rows={2}
                            placeholder={done ? "Journey launching…" : "Type your answer…"}
                            className="min-h-[44px] flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none ring-dashboard-primary/0 transition placeholder:text-slate-400 focus:border-dashboard-primary focus:ring-2 focus:ring-dashboard-primary/20 disabled:opacity-60"
                        />
                        <button
                            type="button"
                            onClick={() => submit()}
                            disabled={done || !input.trim()}
                            className="flex h-11 w-11 shrink-0 items-center justify-center self-end rounded-xl bg-dashboard-primary text-white shadow-sm hover:opacity-90 disabled:opacity-40"
                            aria-label="Send"
                        >
                            <Send className="h-4 w-4" />
                        </button>
                    </div>
                    <p className="mt-2 text-[10px] text-slate-400">Demo only — not linked to bank core systems.</p>
                </div>
            </div>
        </div>
    );
}

/** Renders segments **like** Markdown bold markers as strong text */
function splitBold(text: string, opts?: { strongClassName?: string }) {
    const strongClass = opts?.strongClassName ?? "font-semibold text-slate-900";
    const parts = text.split(/\*\*(.+?)\*\*/g);
    if (parts.length === 1) return text;
    const out: React.ReactNode[] = [];
    parts.forEach((p, i) => {
        if (i % 2 === 1) {
            out.push(
                <strong key={i} className={strongClass}>
                    {p}
                </strong>,
            );
        } else if (p) {
            out.push(<React.Fragment key={i}>{p}</React.Fragment>);
        }
    });
    return out;
}
