"use client";

import React from "react";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RmNudgeEvent, RmNudgeMode } from "@/lib/hrmsSync";
import { formatRmNudgeDisplayDate, formatRmNudgeRelative } from "@/lib/hrmsSync";

function modeIcon(mode: RmNudgeMode) {
  switch (mode) {
    case "WhatsApp":
      return <MessageCircle className="w-4 h-4 text-emerald-600" aria-hidden />;
    case "SMS":
      return <Phone className="w-4 h-4 text-dashboard-primary" aria-hidden />;
    default:
      return <Mail className="w-4 h-4 text-slate-600" aria-hidden />;
  }
}

interface RmNudgeInboxRowProps {
  ev: RmNudgeEvent;
  compact?: boolean;
  onResume?: () => void;
  onMarkRead?: () => void;
}

export default function RmNudgeInboxRow({ ev, compact, onResume, onMarkRead }: RmNudgeInboxRowProps) {
  const [open, setOpen] = React.useState(false);

  return (
    <div
      className={cn(
        "rounded-xl border transition-colors",
        ev.read ? "border-slate-100 bg-white" : "border-dashboard-primary/20 bg-[#F8FAFC]",
      )}
    >
      <div className={cn("flex gap-3", compact ? "p-3" : "p-4")}>
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
            ev.read ? "border-slate-100 bg-slate-50" : "border-dashboard-primary/15 bg-white",
          )}
        >
          {modeIcon(ev.mode)}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <h4 className="text-sm font-semibold text-slate-900 leading-snug">{ev.notificationTitle}</h4>
            {!ev.read && (
              <span className="text-[10px] font-bold uppercase tracking-wide text-dashboard-primary">New</span>
            )}
            <span className="text-[11px] text-slate-400 ml-auto shrink-0" title={formatRmNudgeDisplayDate(ev.createdAt)}>
              {formatRmNudgeRelative(ev.createdAt)}
            </span>
          </div>
          <p className={cn("text-sm text-slate-600 leading-relaxed", !open && "line-clamp-2")}>{ev.message}</p>
          {!compact && (
            <button
              type="button"
              className="text-xs font-medium text-dashboard-primary hover:underline"
              onClick={() => setOpen((o) => !o)}
            >
              {open ? "Hide details" : "Details"}
            </button>
          )}
          {open && !compact && (
            <dl className="grid grid-cols-1 gap-1 rounded-lg bg-slate-50/80 px-3 py-2 text-[11px] text-slate-500 sm:grid-cols-2">
              <div>
                <span className="text-slate-400">Ref</span> {ev.referenceId}
              </div>
              <div>
                <span className="text-slate-400">Journey</span> {ev.journeyCategory}
              </div>
              <div>
                <span className="text-slate-400">Channel</span> {ev.mode}
              </div>
              <div>
                <span className="text-slate-400">Sent</span> {formatRmNudgeDisplayDate(ev.createdAt)}
              </div>
            </dl>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            {onResume && (
              <button
                type="button"
                onClick={onResume}
                className="inline-flex h-8 items-center rounded-lg bg-dashboard-primary px-3 text-xs font-semibold text-white hover:opacity-90"
              >
                Resume
              </button>
            )}
            {!ev.read && onMarkRead && (
              <button type="button" onClick={onMarkRead} className="inline-flex h-8 items-center rounded-lg px-3 text-xs font-medium text-slate-600 hover:bg-slate-100">
                Dismiss
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
